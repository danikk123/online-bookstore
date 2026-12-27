import argparse
import os
import sys
from datetime import datetime, timezone

from pymongo import MongoClient
from pymongo.errors import PyMongoError
from pymongo.write_concern import WriteConcern


def show_book(db, isbn):
    """Operation 1: everything the book page needs, in one query."""
    book = db.books.find_one(
        {"isbn": isbn},
        {"_id": 0, "title": 1, "authors.name": 1, "price": 1, "stock": 1,
         "ratingAvg": 1, "ratingCount": 1, "latestReviews": 1})
    if book is None:
        sys.exit(f"No book with ISBN {isbn}")
    print(f"{book['title']} by {', '.join(a['name'] for a in book['authors'])}")
    print(f"{book['price']} KZT, {book['stock']} in stock, "
          f"rating {book['ratingAvg']} ({book['ratingCount']} reviews)")
    for r in book["latestReviews"]:
        print(f"  {r['rating']}/5  {r['customerName']}: {r.get('title', '')}")


def place_order(db, email, isbn, quantity):
    """Operation 3: reserve stock atomically, then insert the order."""
    customer = db.customers.find_one({"email": email})
    if customer is None or not customer["addresses"]:
        sys.exit("Unknown customer or no delivery address")
    book = db.books.find_one_and_update(
        {"isbn": isbn, "stock": {"$gte": quantity}},
        {"$inc": {"stock": -quantity, "soldCount": quantity}})
    if book is None:
        sys.exit("Unknown book or not enough stock")

    now = datetime.now(timezone.utc)
    address = next((a for a in customer["addresses"] if a["isDefault"]), customer["addresses"][0])
    order = {
        "orderNo": f"ORD-{int(now.timestamp() * 1000)}",
        "customerId": customer["_id"],
        "items": [{"bookId": book["_id"], "title": book["title"],
                   "price": book["price"], "quantity": quantity}],
        "total": book["price"] * quantity,
        "status": "new",
        "statusHistory": [{"status": "new", "at": now}],
        "shippingAddress": {k: address[k] for k in ("city", "street", "postalCode")},
        "paymentMethod": "kaspi",
        "createdAt": now,
    }
    try:
        db.orders.with_options(write_concern=WriteConcern("majority")).insert_one(order)
    except PyMongoError:
        rollback = db.books.update_one(
            {"_id": book["_id"]},
            {"$inc": {"stock": quantity, "soldCount": -quantity}},
        )
        if rollback.modified_count != 1:
            raise RuntimeError(
                "Order insertion failed and stock compensation also failed; "
                "reconcile this book's stock and soldCount manually."
            )
        raise
    print(f"Order {order['orderNo']} created, total {order['total']} KZT")


def main():
    parser = argparse.ArgumentParser(description="Bookstore client")
    sub = parser.add_subparsers(dest="command", required=True)
    show = sub.add_parser("show", help="show a book page")
    show.add_argument("isbn")
    order = sub.add_parser("order", help="order a book")
    order.add_argument("email")
    order.add_argument("isbn")
    order.add_argument("quantity", type=int, choices=range(1, 11))
    args = parser.parse_args()

    uri = os.environ.get("MONGODB_URI")
    if not uri:
        sys.exit("Set the MONGODB_URI environment variable (see .env.example)")
    with MongoClient(uri) as client:
        db = client["bookstore"]
        if args.command == "show":
            show_book(db, args.isbn)
        else:
            place_order(db, args.email, args.isbn, args.quantity)


if __name__ == "__main__":
    main()
