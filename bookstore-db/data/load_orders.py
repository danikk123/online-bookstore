"""Loads data/orders.json with insert_many (the other collections use mongoimport).

Run from the project root:  python data/load_orders.py
"""
import os
from pathlib import Path

from bson import json_util
from pymongo import MongoClient

docs = json_util.loads((Path(__file__).parent / "orders.json").read_text(encoding="utf-8"))
with MongoClient(os.environ["MONGODB_URI"]) as client:
    result = client["bookstore"]["orders"].insert_many(docs)
    print(f"inserted {len(result.inserted_ids)} orders")
