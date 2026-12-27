// Operation 5. Add a book to the cart, then set its quantity to three.
db = db.getSiblingDB("bookstore");

const email = "demo.customer@example.com";
const book = db.books.findOne({ isbn: "9786010000003" }, { _id: 1 });
if (!book) throw new Error("Cart book was not found");
if (!db.customers.findOne({ email }, { _id: 1 })) {
  throw new Error("Demo customer was not found");
}

// The predicates prevent duplicate lines and stop the array at 20 entries.
const added = db.customers.updateOne(
  { email, "cart.bookId": { $ne: book._id }, "cart.19": { $exists: false } },
  { $push: { cart: { bookId: book._id, quantity: 1, addedAt: new Date() } } });
if (added.matchedCount === 0) {
  const existing = db.customers.findOne({ email, "cart.bookId": book._id }, { _id: 1 });
  if (!existing) throw new Error("Cart is full (maximum 20 different books)");
}

const changed = db.customers.updateOne(
  { email, "cart.bookId": book._id },
  { $set: { "cart.$.quantity": 3 } });
if (changed.matchedCount !== 1) throw new Error("Cart line could not be updated");

printjson(db.customers.findOne({ email }, { _id: 0, name: 1, cart: 1 }));
