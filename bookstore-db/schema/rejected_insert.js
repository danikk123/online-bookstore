// Demonstrates that the validator rejects a bad document: rating 7 breaks "maximum: 5".
// Run: mongosh "$MONGODB_URI" --file schema/rejected_insert.js
db = db.getSiblingDB("bookstore");

try {
  db.reviews.insertOne({
    bookId: db.books.findOne()._id,
    customer: { _id: db.customers.findOne()._id, name: "Aruzhan S." },
    rating: 7,
    verifiedPurchase: true,
    createdAt: new Date()
  });
  print("ERROR: the document was accepted");
} catch (e) {
  print(e.name + ": " + e.message);
  printjson(e.errInfo.details.schemaRulesNotSatisfied);
}
