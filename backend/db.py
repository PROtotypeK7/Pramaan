"""MongoDB connection helper."""
from pymongo import MongoClient
from config import config

_client = MongoClient(config.MONGODB_URI, serverSelectionTimeoutMS=2500)
db = _client[config.DATABASE_NAME]

def ping():
    _client.admin.command("ping")
    return True
