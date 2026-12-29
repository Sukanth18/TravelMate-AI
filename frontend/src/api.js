const API_BASE = "http://localhost:8000";

export const chat = async (message, language) => {
  const formData = new FormData();
  formData.append("message", message);
  formData.append("language", language);
  const resp = await fetch(`${API_BASE}/chat`, { method: "POST", body: formData });
  return await resp.json();
};

export const transcribe = async (audioBlob) => {
  const formData = new FormData();
  formData.append("file", audioBlob, "recording.wav");
  const resp = await fetch(`${API_BASE}/transcribe`, { method: "POST", body: formData });
  return await resp.json();
};

export const summarize = async (text, mode) => {
  const formData = new FormData();
  formData.append("text", text);
  formData.append("mode", mode);
  const resp = await fetch(`${API_BASE}/summarize`, { method: "POST", body: formData });
  return await resp.json();
};

export const generateItinerary = async (dest, days, travelers, interests, language = "English") => {
  const formData = new FormData();
  formData.append("dest", dest);
  formData.append("days", days);
  formData.append("travelers", travelers);
  formData.append("interests", interests);
  formData.append("language", language);
  const resp = await fetch(`${API_BASE}/itinerary`, { method: "POST", body: formData });
  return await resp.json();
};

export const getCuratedPlaces = async () => {
  const resp = await fetch(`${API_BASE}/places`);
  return await resp.json();
};

export const getRegions = async () => {
  const resp = await fetch(`${API_BASE}/regions`);
  return await resp.json();
};

export const getRegionPlaces = async (state) => {
  const resp = await fetch(`${API_BASE}/region_places/${state}`);
  return await resp.json();
};

export const getTTS = async (text, language) => {
  const formData = new FormData();
  formData.append("text", text);
  formData.append("language", language);
  const resp = await fetch(`${API_BASE}/tts`, { method: "POST", body: formData });
  return await resp.json();
};

// ─── Journal (MongoDB) ─────────────────────────────────────────────

export const getJournalEntries = async () => {
  const resp = await fetch(`${API_BASE}/journal`);
  return await resp.json();
};

export const createJournalEntry = async (entry) => {
  const formData = new FormData();
  formData.append("type_label", entry.type.label);
  formData.append("type_color", entry.type.color);
  formData.append("type_icon", entry.type.icon);
  formData.append("location", entry.location);
  formData.append("date", entry.date);
  formData.append("description", entry.description);
  formData.append("tags", JSON.stringify(entry.tags));
  const resp = await fetch(`${API_BASE}/journal`, { method: "POST", body: formData });
  return await resp.json();
};

export const deleteJournalEntry = async (entryId) => {
  const resp = await fetch(`${API_BASE}/journal/${entryId}`, { method: "DELETE" });
  return await resp.json();
};
