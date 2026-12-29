import torch
import torch.nn as nn
import torch.optim as optim
import pandas as pd
import os

from transformers import (
    AutoTokenizer,
    AutoModelForSeq2SeqLM,
    Seq2SeqTrainingArguments,
    Seq2SeqTrainer
)

from datasets import Dataset

# =========================================
# 🔹 CUSTOM LSTM ENCODER
# =========================================
class Encoder(nn.Module):
    def __init__(self, vocab_size, embed_size, hidden_size):
        super().__init__()
        self.embedding = nn.Embedding(vocab_size, embed_size)
        self.lstm = nn.LSTM(embed_size, hidden_size, batch_first=True)

    def forward(self, x):
        embedded = self.embedding(x)
        _, (hidden, cell) = self.lstm(embedded)
        return hidden, cell


# =========================================
# 🔹 CUSTOM LSTM DECODER
# =========================================
class Decoder(nn.Module):
    def __init__(self, vocab_size, embed_size, hidden_size):
        super().__init__()
        self.embedding = nn.Embedding(vocab_size, embed_size)
        self.lstm = nn.LSTM(embed_size, hidden_size, batch_first=True)
        self.fc = nn.Linear(hidden_size, vocab_size)

    def forward(self, x, hidden, cell):
        x = x.unsqueeze(1)
        embedded = self.embedding(x)
        output, (hidden, cell) = self.lstm(embedded, (hidden, cell))
        prediction = self.fc(output.squeeze(1))
        return prediction, hidden, cell


# =========================================
# 🔹 SEQ2SEQ MODEL
# =========================================
class Seq2Seq(nn.Module):
    def __init__(self, encoder, decoder, device):
        super().__init__()
        self.encoder = encoder
        self.decoder = decoder
        self.device = device

    def forward(self, src, trg):
        batch_size = src.shape[0]
        trg_len = trg.shape[1]
        vocab_size = self.decoder.fc.out_features

        outputs = torch.zeros(batch_size, trg_len, vocab_size).to(self.device)

        hidden, cell = self.encoder(src)
        input_token = trg[:, 0]

        for t in range(1, trg_len):
            output, hidden, cell = self.decoder(input_token, hidden, cell)
            outputs[:, t] = output
            input_token = output.argmax(1)

        return outputs


# =========================================
# 🔹 MAIN TRAINER
# =========================================
class TravelModelTrainer:
    def __init__(self, use_custom=False):
        self.use_custom = use_custom

        if not use_custom:
            print("🚀 Using FLAN-T5 Transformer Model")
            self.tokenizer = AutoTokenizer.from_pretrained("google/flan-t5-small")
            self.model = AutoModelForSeq2SeqLM.from_pretrained("google/flan-t5-small")

        else:
            print("🚀 Using Custom LSTM Encoder-Decoder")
            self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")


    # -----------------------------------------
    # LOAD DATASET
    # -----------------------------------------
    def load_dataset(self, file_path):
        df = pd.read_csv(file_path)
        df = df.dropna().drop_duplicates()

        text_column = "review"  # 🔥 CHANGE THIS

        df["query"] = "summarize: " + df[text_column].astype(str)
        df["response"] = df[text_column].astype(str)

        df = df[["query", "response"]]
        df = df.sample(n=min(2000, len(df)))

        return df


    # =========================================
    # 🔹 TRANSFORMER TRAINING
    # =========================================
    def train_transformer(self, df):

        dataset = Dataset.from_pandas(df)

        def preprocess(examples):
            inputs = self.tokenizer(
                examples["query"],
                truncation=True,
                padding="max_length",
                max_length=128
            )
            labels = self.tokenizer(
                examples["response"],
                truncation=True,
                padding="max_length",
                max_length=128
            )
            inputs["labels"] = labels["input_ids"]
            return inputs

        dataset = dataset.map(preprocess, batched=True)

        args = Seq2SeqTrainingArguments(
            output_dir="./results",
            num_train_epochs=2,
            per_device_train_batch_size=4,
            report_to="none"
        )

        trainer = Seq2SeqTrainer(
            model=self.model,
            args=args,
            train_dataset=dataset,
            tokenizer=self.tokenizer
        )

        trainer.train()


    # =========================================
    # 🔹 CUSTOM LSTM TRAINING
    # =========================================
    def train_lstm(self, df):

        from collections import Counter

        def build_vocab(texts):
            vocab = {"<pad>":0, "<sos>":1, "<eos>":2}
            idx = 3
            for text in texts:
                for word in text.split():
                    if word not in vocab:
                        vocab[word] = idx
                        idx += 1
            return vocab

        vocab = build_vocab(df["query"].tolist() + df["response"].tolist())

        def encode(text, max_len=20):
            tokens = ["<sos>"] + text.split() + ["<eos>"]
            ids = [vocab.get(t, 0) for t in tokens]
            ids += [0]*(max_len - len(ids))
            return ids[:max_len]

        X = torch.tensor([encode(q) for q in df["query"]]).to(self.device)
        Y = torch.tensor([encode(r) for r in df["response"]]).to(self.device)

        vocab_size = len(vocab)

        encoder = Encoder(vocab_size, 128, 256)
        decoder = Decoder(vocab_size, 128, 256)

        model = Seq2Seq(encoder, decoder, self.device).to(self.device)

        optimizer = optim.Adam(model.parameters(), lr=0.001)
        loss_fn = nn.CrossEntropyLoss(ignore_index=0)

        print("🧠 Training LSTM model...")

        for epoch in range(30):
            output = model(X, Y)

            output = output[:, 1:].reshape(-1, vocab_size)
            target = Y[:, 1:].reshape(-1)

            loss = loss_fn(output, target)

            optimizer.zero_grad()
            loss.backward()
            optimizer.step()

            if epoch % 5 == 0:
                print(f"Epoch {epoch}, Loss: {loss.item()}")

        self.lstm_model = model
        self.vocab = vocab


    # =========================================
    # 🔹 TRAIN SWITCH
    # =========================================
    def train(self, file_path):
        df = self.load_dataset(file_path)

        if self.use_custom:
            self.train_lstm(df)
        else:
            self.train_transformer(df)


    # =========================================
    # 🔹 INFERENCE
    # =========================================
    def inference(self, text):

        if not self.use_custom:
            inputs = self.tokenizer("summarize: " + text, return_tensors="pt")
            outputs = self.model.generate(inputs["input_ids"], max_length=100)
            return self.tokenizer.decode(outputs[0], skip_special_tokens=True)

        else:
            device = self.device
            vocab = self.vocab
            inv_vocab = {v:k for k,v in vocab.items()}

            def encode(text):
                tokens = ["<sos>"] + text.split()
                return [vocab.get(t, 0) for t in tokens]

            input_tensor = torch.tensor([encode(text)]).to(device)

            hidden, cell = self.lstm_model.encoder(input_tensor)

            word = torch.tensor([vocab["<sos>"]]).to(device)

            result = []

            for _ in range(20):
                output, hidden, cell = self.lstm_model.decoder(word, hidden, cell)
                best = output.argmax(1).item()
                if best == vocab["<eos>"]:
                    break
                result.append(inv_vocab.get(best, ""))
                word = torch.tensor([best]).to(device)

            return " ".join(result)


# =========================================
# RUN
# =========================================
if __name__ == "__main__":

    # 🔥 CHANGE THIS
    dataset_path = "C:\Users\Admin\Desktop\NLP\Travel\dataset\descriptions.csv"

    # 🔹 Choose model
    trainer = TravelModelTrainer(use_custom=False)  
    # False = FLAN-T5
    # True = LSTM Encoder-Decoder

    trainer.train(dataset_path)

    print("\n🌍 Travel Chatbot Ready (type 'exit')")

    while True:
        text = input("You: ")
        if text.lower() == "exit":
            break
        print("Bot:", trainer.inference(text))