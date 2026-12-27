"""Generates the synthetic bookstore data set (deterministic: same output on every run).

Run from the project root:  python data/generate.py
Writes data/{authors,books,customers,orders,reviews}.json in MongoDB Extended JSON
and one sample document per collection into data/samples/.
"""
import random
from collections import defaultdict
from datetime import datetime, timedelta, timezone
from pathlib import Path

from bson import ObjectId, json_util
from faker import Faker

SEED = 2026
random.seed(SEED)
Faker.seed(SEED)
fake = Faker("en_US")

OUT = Path(__file__).resolve().parent
N_AUTHORS, N_BOOKS, N_CUSTOMERS, N_ORDERS = 200, 600, 800, 3000
START = datetime(2026, 1, 1, tzinfo=timezone.utc)
END = datetime(2026, 12, 20, tzinfo=timezone.utc)

FIRST = ["Aigerim", "Alikhan", "Aruzhan", "Arman", "Dana", "Daulet", "Dias", "Kamila",
         "Madina", "Miras", "Nurlan", "Saule", "Timur", "Zarina", "Yerlan", "Aliya",
         "Anna", "Ivan", "Maria", "Sergey", "Elena", "John", "Emma", "David", "Sofia"]
LAST = ["Akhmetov", "Seitkali", "Nurgaliyev", "Omarova", "Kassymov", "Tulegenov",
        "Abdrakhman", "Ibraimova", "Sadykov", "Zhumabek", "Ivanov", "Petrova",
        "Smith", "Brown", "Miller", "Wilson", "Kim", "Lee", "Garcia", "Novak"]
ADJ = ["Silent", "Hidden", "Golden", "Last", "Distant", "Broken", "Northern", "Forgotten",
       "Patient", "Electric", "Crimson", "Quiet", "Endless", "Practical", "Modern", "Little"]
NOUN = ["Steppe", "River", "Library", "Garden", "Algorithm", "Horizon", "Caravan", "Winter",
        "Mountain", "City", "Compass", "Orchard", "Signal", "Promise", "Archive", "Falcon"]
PATTERNS = ["The {a} {n}", "{a} {n}", "The {n} of the {a} {m}", "A {n} in {c}",
            "{n} and {m}", "Notes on the {a} {n}"]
CATEGORIES = ["Fiction", "Classics", "Science Fiction", "Fantasy", "Mystery", "Business",
              "Programming", "Science", "History", "Children", "Self-Help", "Kazakh Literature"]
CITIES = ["Astana", "Almaty", "Shymkent", "Karaganda", "Aktobe", "Kyzylorda", "Atyrau", "Pavlodar"]
CITY_W = [30, 35, 10, 8, 6, 5, 3, 3]
STREETS = ["Abay Ave", "Dostyk Ave", "Kunaev St", "Satpayev St", "Mangilik El Ave",
           "Auezov St", "Tole Bi St", "Kabanbay Batyr Ave"]
COUNTRIES = ["Kazakhstan", "United Kingdom", "United States", "Russia", "Japan", "France", "Germany"]
REVIEW_TITLES = {
    1: ["Disappointing", "Could not finish it"],
    2: ["Below expectations", "Weak second half"],
    3: ["Decent", "Good in places"],
    4: ["Really enjoyed it", "Worth reading"],
    5: ["Excellent", "One of the best this year"],
}


def oid(when):
    """Reproducible ObjectId: creation time plus 8 seeded random bytes."""
    return ObjectId(int(when.timestamp()).to_bytes(4, "big") + random.randbytes(8))


def between(a, b):
    return a + timedelta(seconds=random.randint(0, max(0, int((b - a).total_seconds()))))


def person():
    return f"{random.choice(FIRST)} {random.choice(LAST)}"


def address(label="home", default=True):
    return {"label": label, "city": random.choices(CITIES, CITY_W)[0],
            "street": f"{random.choice(STREETS)} {random.randint(1, 200)}",
            "postalCode": f"{random.randint(10000, 160000):06d}", "isDefault": default}


def zipf(n, s):
    return [1 / (i + 1) ** s for i in range(n)]


authors = []
for i in range(N_AUTHORS):
    created = between(datetime(2025, 9, 1, tzinfo=timezone.utc), START)
    authors.append({"_id": oid(created), "name": person(),
                    "country": random.choice(COUNTRIES),
                    "birthYear": random.randint(1930, 2000),
                    "bio": fake.sentence(nb_words=14), "createdAt": created})

books, titles = [], set()
author_w = zipf(N_AUTHORS, 0.7)
for i in range(N_BOOKS):
    while True:
        a_adj = random.choice(ADJ)
        n, m = random.sample(NOUN, 2)
        title = random.choice(PATTERNS).format(a=a_adj, n=n, m=m, c=random.choice(CITIES))
        if title not in titles:
            titles.add(title)
            break
    how_many = random.choices([1, 2, 3], [85, 12, 3])[0]
    chosen = []
    while len(chosen) < how_many:
        a = random.choices(authors, author_w)[0]
        if a not in chosen:
            chosen.append(a)
    created = between(datetime(2025, 10, 1, tzinfo=timezone.utc), START)
    books.append({
        "_id": oid(created), "isbn": f"978601{i + 1:07d}", "title": title,
        "authors": [{"_id": a["_id"], "name": a["name"]} for a in chosen],
        "categories": random.sample(CATEGORIES, random.choices([1, 2, 3], [60, 30, 10])[0]),
        "language": random.choices(["en", "ru", "kk"], [45, 35, 20])[0],
        "format": random.choices(["paperback", "hardcover", "ebook"], [60, 25, 15])[0],
        "price": random.randrange(1500, 15000, 100), "stock": 0,
        "pages": random.randint(80, 900),
        "publishedAt": between(datetime(1995, 1, 1, tzinfo=timezone.utc), created),
        "soldCount": 0, "ratingSum": 0, "ratingCount": 0, "ratingAvg": 0,
        "latestReviews": [], "createdAt": created})
    books[-1]["stock"] = random.choices([0, random.randint(1, 4), random.randint(5, 120)],
                                        [3, 8, 89])[0]
books[0]["stock"] = 250          # the best seller used by the demo queries

customers = []
for i in range(N_CUSTOMERS):
    reg = START - timedelta(days=30) + (END - START) * (i / N_CUSTOMERS) * 0.9
    name = person()
    first, last = name.lower().split()
    addresses = [address()]
    if random.random() < 0.25:
        addresses.append(address("work", False))
    customers.append({"_id": oid(reg), "name": name,
                      "email": f"{first}.{last}{i}@example.com",
                      "phone": "+7" + f"{random.randint(7000000000, 7789999999)}",
                      "addresses": addresses, "cart": [], "registeredAt": reg})
customers[0]["email"] = "demo.customer@example.com"

book_w = zipf(N_BOOKS, 0.9)
customer_w = zipf(N_CUSTOMERS, 0.5)


def pick_books(k):
    out = []
    while len(out) < k:
        b = random.choices(books, book_w)[0]
        if b not in out:
            out.append(b)
    return out


for c in customers:
    if random.random() < 0.3:
        c["cart"] = [{"bookId": b["_id"], "quantity": random.choices([1, 2], [90, 10])[0],
                      "addedAt": between(END - timedelta(days=14), END)}
                     for b in pick_books(random.randint(1, 4))]

# Order dates: sales grow through the year.
dates = sorted(START + (END - START) * random.betavariate(1.6, 1.0) for _ in range(N_ORDERS))
orders, delivered = [], []
for i, when in enumerate(dates):
    when = when.replace(microsecond=0)
    while True:
        c = random.choices(customers, customer_w)[0]
        if c["registeredAt"] <= when:
            break
    items = [{"bookId": b["_id"], "title": b["title"], "price": b["price"],
              "quantity": random.choices([1, 2, 3], [85, 12, 3])[0]}
             for b in pick_books(random.choices([1, 2, 3, 4, 5], [50, 27, 13, 7, 3])[0])]
    age = (END - when).days
    if age > 14:
        final = random.choices(["delivered", "cancelled"], [92, 8])[0]
    else:
        final = random.choices(["new", "paid", "shipped", "delivered", "cancelled"],
                               [20, 25, 30, 20, 5])[0]
    flow = ["new", "cancelled"] if final == "cancelled" else \
        ["new", "paid", "shipped", "delivered"][:["new", "paid", "shipped", "delivered"].index(final) + 1]
    history, t = [], when
    for step in flow:
        history.append({"status": step, "at": t})
        t = min(END, t + timedelta(hours=random.randint(2, 48)))
    a = c["addresses"][0]
    order = {"_id": oid(when), "orderNo": f"ORD-{i + 1:06d}", "customerId": c["_id"],
             "items": items, "total": sum(x["price"] * x["quantity"] for x in items),
             "status": final, "statusHistory": history,
             "shippingAddress": {k: a[k] for k in ("city", "street", "postalCode")},
             "paymentMethod": random.choices(["kaspi", "card", "cash_on_delivery"], [55, 35, 10])[0],
             "createdAt": when}
    orders.append(order)
    if final != "cancelled":
        by_id = {b["_id"]: b for b in books}
        for x in items:
            by_id[x["bookId"]]["soldCount"] += x["quantity"]
    if final == "delivered":
        delivered.append((c, order))

# Reviews only from customers who received the book; at most one per customer and book.
reviews, seen = [], set()
by_id = {b["_id"]: b for b in books}
quality = {b["_id"]: random.choice([2.8, 3.5, 4.0, 4.3, 4.6]) for b in books}
for c, o in delivered:
    for x in o["items"]:
        key = (c["_id"], x["bookId"])
        if key in seen or random.random() > 0.3:
            continue
        seen.add(key)
        rating = min(5, max(1, round(random.gauss(quality[x["bookId"]], 0.9))))
        when = between(o["statusHistory"][-1]["at"], END).replace(microsecond=0)
        reviews.append({"_id": oid(when), "bookId": x["bookId"],
                        "customer": {"_id": c["_id"], "name": c["name"]}, "rating": rating,
                        "title": random.choice(REVIEW_TITLES[rating]),
                        "text": fake.paragraph(nb_sentences=3), "verifiedPurchase": True,
                        "createdAt": when})

# Computed and Subset pattern values are derived from the reviews, so they always agree.
per_book = defaultdict(list)
for r in reviews:
    per_book[r["bookId"]].append(r)
for book_id, rs in per_book.items():
    b = by_id[book_id]
    b["ratingCount"] = len(rs)
    b["ratingSum"] = sum(r["rating"] for r in rs)
    b["ratingAvg"] = round(b["ratingSum"] / b["ratingCount"], 2)
    b["latestReviews"] = [{"reviewId": r["_id"], "customerName": r["customer"]["name"],
                           "rating": r["rating"], "title": r["title"], "createdAt": r["createdAt"]}
                          for r in sorted(rs, key=lambda r: r["createdAt"], reverse=True)[:5]]


def dump(path, value):
    path.write_text(value + "\n", encoding="utf-8")


def to_json(doc, **kw):
    return json_util.dumps(doc, json_options=json_util.RELAXED_JSON_OPTIONS,
                           ensure_ascii=False, **kw)


(OUT / "samples").mkdir(exist_ok=True)
for name, docs in [("authors", authors), ("books", books), ("customers", customers),
                   ("orders", orders), ("reviews", reviews)]:
    dump(OUT / f"{name}.json", "[\n" + ",\n".join(to_json(d) for d in docs) + "\n]")
    if name == "books":
        sample = next(d for d in docs if len(d["authors"]) == 2 and d["ratingCount"] >= 2)
    elif name == "customers":
        sample = next(d for d in docs if d["cart"] and len(d["addresses"]) == 2)
    elif name == "orders":
        sample = next(d for d in docs if d["status"] == "delivered" and len(d["items"]) == 2)
    else:
        sample = docs[0]
    dump(OUT / "samples" / f"{name[:-1]}.json", to_json(sample, indent=2))
    print(f"{name:10s} {len(docs):5d}")
