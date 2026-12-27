// Operation 10. A delivery arrives: add two new titles, then list books that need
// reordering (fewer than 5 copies, excluding e-books), lowest stock first.
db = db.getSiblingDB("bookstore");

const author = db.authors.findOne({}, { name: 1 });
if (!author) throw new Error("At least one author is required before adding books");
const isbn = n => "979" + String(Date.now()).slice(-9) + n;   // unique on every run
const base = {
  authors: [{ _id: author._id, name: author.name }], language: "en",
  soldCount: 0, ratingSum: 0, ratingCount: 0, ratingAvg: 0, latestReviews: [],
  createdAt: new Date()
};
printjson(db.books.insertMany([
  { ...base, isbn: isbn(1), title: "Designing Documents", categories: ["Programming"],
    format: "paperback", price: 8900, stock: 3 },
  { ...base, isbn: isbn(2), title: "Queries at Dawn", categories: ["Fiction"],
    format: "hardcover", price: 6400, stock: 40 }
]));

printjson(db.books.find(
  { stock: { $lt: 5 }, format: { $ne: "ebook" } },
  { _id: 0, title: 1, format: 1, stock: 1, soldCount: 1 }
).sort({ stock: 1, soldCount: -1 }).limit(5).toArray());
