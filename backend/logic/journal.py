from pymongo import MongoClient
from bson import ObjectId
from datetime import datetime

# MongoDB Connection
client = MongoClient("mongodb://localhost:27017/")
db = client["travelmate"]
journal_collection = db["journal_entries"]

def get_all_entries():
    """Fetch all journal entries, sorted by date descending."""
    entries = list(journal_collection.find().sort("date", -1))
    for entry in entries:
        entry["_id"] = str(entry["_id"])
    return entries

def create_entry(entry_data):
    """Insert a new journal entry into MongoDB."""
    doc = {
        "type_label": entry_data.get("type_label", "Impression"),
        "type_color": entry_data.get("type_color", "#6366F1"),
        "type_icon": entry_data.get("type_icon", "💭"),
        "location": entry_data.get("location", ""),
        "date": entry_data.get("date", datetime.now().strftime("%Y-%m-%d")),
        "description": entry_data.get("description", ""),
        "tags": entry_data.get("tags", []),
        "created_at": datetime.now().isoformat()
    }
    result = journal_collection.insert_one(doc)
    doc["_id"] = str(result.inserted_id)
    return doc

def delete_entry(entry_id):
    """Delete a journal entry by its MongoDB _id."""
    result = journal_collection.delete_one({"_id": ObjectId(entry_id)})
    return result.deleted_count > 0

def seed_default_entries():
    """Seed default entries if the collection is empty."""
    if journal_collection.count_documents({}) == 0:
        defaults = [
            {
                "type_label": "Impression",
                "type_color": "#6366F1",
                "type_icon": "💭",
                "location": "Ooty, Tamil Nadu",
                "date": "2025-04-10",
                "description": "I sat beneath an old eucalyptus tree in the Botanical Gardens, watching the mist roll through like ocean waves over the Nilgiri Hills. The air smelled of tea leaves and damp earth. A toy train whistled somewhere in the distance, and for a moment, time stood perfectly still.",
                "tags": ["#travel", "#naturelove", "#scenicviews", "#peaceful", "#slowtravel", "#mountainview"],
                "created_at": datetime.now().isoformat()
            },
            {
                "type_label": "New Place",
                "type_color": "#10B981",
                "type_icon": "📍",
                "location": "Jaisalmer, Rajasthan",
                "date": "2025-03-22",
                "description": "Somewhere between the golden dunes and the endless sky, I found a silence I didn't know existed. The fort glowed like amber at sunset, and the desert wind carried stories of ancient caravans. I stayed until the stars came out — thousands of them, undimmed by city light.",
                "tags": ["#adventure", "#desertvibes", "#sunset", "#explore", "#bucketlist"],
                "created_at": datetime.now().isoformat()
            },
            {
                "type_label": "Tip",
                "type_color": "#F59E0B",
                "type_icon": "💡",
                "location": "Munnar, Kerala",
                "date": "2025-03-15",
                "description": "If you're heading to Munnar, go during September. Not only will you avoid the peak-season crowds, but the tea estates are at their greenest after the monsoon. Wake up early for Eravikulam — the Nilgiri Tahr sightings are best before 8 AM.",
                "tags": ["#nature", "#greenery", "#traveldiaries", "#calmvibes", "#landscape"],
                "created_at": datetime.now().isoformat()
            }
        ]
        journal_collection.insert_many(defaults)
        print("[OK] Seeded 3 default journal entries.")
