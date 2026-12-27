// Operation 2. Which in-stock Fiction or Fantasy books cost at most 7000 KZT and are
// rated above 4.0? Best sellers first, top 5.
db = db.getSiblingDB("bookstore");

printjson(db.books.find(
  { $and: [
      { categories: { $in: ["Fiction", "Fantasy"] } },
      { price: { $lte: 7000 } },
      { stock: { $gt: 0 } },
      { ratingAvg: { $gt: 4 } }
  ] },
  { _id: 0, title: 1, price: 1, stock: 1, ratingAvg: 1, soldCount: 1 }
).sort({ soldCount: -1 }).limit(5).toArray());
