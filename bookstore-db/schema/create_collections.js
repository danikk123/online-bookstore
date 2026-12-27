// Creates the five collections of the bookstore with strict $jsonSchema validators.
// Run: mongosh "$MONGODB_URI" --file schema/create_collections.js
// WARNING: this reset script drops all five collections and their data. Run it only when you intend to rebuild the database.
db = db.getSiblingDB("bookstore");

const CATEGORIES = ["Fiction", "Classics", "Science Fiction", "Fantasy", "Mystery", "Business",
  "Programming", "Science", "History", "Children", "Self-Help", "Kazakh Literature"];
const STATUSES = ["new", "paid", "shipped", "delivered", "cancelled"];

const id = { bsonType: "objectId" };
const date = { bsonType: "date" };
const str = (min, max) => ({ bsonType: "string", minLength: min, maxLength: max });
const int = (min, max) => ({ bsonType: "int", minimum: min, maximum: max });
const obj = (required, properties) =>
  ({ bsonType: "object", required, additionalProperties: false, properties });
const arr = (items, minItems, maxItems) => ({ bsonType: "array", minItems, maxItems, items });

function create(name, required, properties) {
  db.getCollection(name).drop();
  db.createCollection(name, {
    validator: { $jsonSchema: obj(required, { _id: id, ...properties }) },
    validationLevel: "strict",
    validationAction: "error"
  });
  print("created " + name);
}

create("authors", ["name", "country", "createdAt"], {
  name: str(2, 100),
  country: str(2, 60),
  birthYear: int(1000, 2015),
  bio: str(0, 1000),
  createdAt: date
});

create("books", ["isbn", "title", "authors", "categories", "language", "format", "price",
  "stock", "soldCount", "ratingSum", "ratingCount", "ratingAvg", "latestReviews", "createdAt"], {
  isbn: { bsonType: "string", pattern: "^97[89][0-9]{10}$" },
  title: str(1, 200),
  authors: arr(obj(["_id", "name"], { _id: id, name: str(2, 100) }), 1, 5),
  categories: { ...arr({ enum: CATEGORIES }, 1, 3), uniqueItems: true },
  language: { enum: ["en", "ru", "kk"] },
  format: { enum: ["paperback", "hardcover", "ebook"] },
  price: int(500, 100000),
  stock: int(0, 10000),
  pages: int(1, 5000),
  publishedAt: date,
  soldCount: int(0, 10000000),
  ratingSum: int(0, 50000000),
  ratingCount: int(0, 10000000),
  ratingAvg: { bsonType: "number", minimum: 0, maximum: 5 },
  latestReviews: arr(obj(["reviewId", "customerName", "rating", "createdAt"], {
    reviewId: id, customerName: str(2, 100), rating: int(1, 5),
    title: str(0, 120), createdAt: date
  }), 0, 5),
  createdAt: date
});

create("customers", ["name", "email", "addresses", "cart", "registeredAt"], {
  name: str(2, 100),
  email: { bsonType: "string", pattern: "^[^@ ]+@[^@ ]+\\.[a-z]{2,}$" },
  phone: { bsonType: "string", pattern: "^\\+7[0-9]{10}$" },
  addresses: arr(obj(["label", "city", "street", "postalCode", "isDefault"], {
    label: { enum: ["home", "work", "other"] },
    city: str(2, 60), street: str(3, 120),
    postalCode: { bsonType: "string", pattern: "^[0-9]{6}$" },
    isDefault: { bsonType: "bool" }
  }), 0, 5),
  cart: arr(obj(["bookId", "quantity", "addedAt"], {
    bookId: id, quantity: int(1, 10), addedAt: date
  }), 0, 20),
  registeredAt: date
});

create("orders", ["orderNo", "customerId", "items", "total", "status", "statusHistory",
  "shippingAddress", "paymentMethod", "createdAt"], {
  orderNo: { bsonType: "string", pattern: "^ORD-[0-9]{6,}$" },
  customerId: id,
  items: arr(obj(["bookId", "title", "price", "quantity"], {
    bookId: id, title: str(1, 200), price: int(500, 100000), quantity: int(1, 10)
  }), 1, 20),
  total: int(500, 20000000),
  status: { enum: STATUSES },
  statusHistory: arr(obj(["status", "at"], { status: { enum: STATUSES }, at: date }), 1, 10),
  shippingAddress: obj(["city", "street", "postalCode"], {
    city: str(2, 60), street: str(3, 120),
    postalCode: { bsonType: "string", pattern: "^[0-9]{6}$" }
  }),
  paymentMethod: { enum: ["card", "kaspi", "cash_on_delivery"] },
  createdAt: date
});

create("reviews", ["bookId", "customer", "rating", "verifiedPurchase", "createdAt"], {
  bookId: id,
  customer: obj(["_id", "name"], { _id: id, name: str(2, 100) }),
  rating: int(1, 5),
  title: str(0, 120),
  text: str(0, 2000),
  verifiedPurchase: { bsonType: "bool" },
  createdAt: date
});
