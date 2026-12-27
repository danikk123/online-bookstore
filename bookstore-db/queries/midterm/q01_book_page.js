// Operation 1. A visitor opens a book page: what are the title, authors, price, stock,
// rating and the five latest reviews of the book with ISBN 9786010000001?
db = db.getSiblingDB("bookstore");

printjson(db.books.findOne(
  { isbn: "9786010000001" },
  { _id: 0, title: 1, "authors.name": 1, price: 1, stock: 1, ratingAvg: 1, ratingCount: 1,
    latestReviews: { $slice: 5 } }
));
