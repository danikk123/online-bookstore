// Operation 9. Author page: who is the author, and which of their books cost more than
// 2000 KZT? (second query follows the reference; filters on an embedded field)
db = db.getSiblingDB("bookstore");

const book = db.books.findOne({ isbn: "9786010000001" }, { authors: 1 });
if (!book || !book.authors.length) throw new Error("No author reference was found");
const ref = book.authors[0];
const author = db.authors.findOne({ _id: ref._id }, { _id: 0, name: 1, country: 1, birthYear: 1 });
if (!author) throw new Error("Author reference is broken");
printjson(author);

printjson(db.books.find(
  { "authors._id": ref._id, price: { $gt: 2000 } },
  { _id: 0, title: 1, price: 1, ratingAvg: 1 }
).sort({ ratingAvg: -1 }).limit(5).toArray());
