// Operation 8. "All reviews" of a book, only the extreme ones (5 stars or 2 and lower),
// newest first, with the city of each reviewer ($lookup follows the reference).
db = db.getSiblingDB("bookstore");

const book = db.books.findOne({ isbn: "9786010000001" }, { _id: 1 });
if (!book) throw new Error("Review book was not found");

printjson(db.reviews.aggregate([
  { $match: { bookId: book._id, $or: [{ rating: { $gt: 4 } }, { rating: { $lte: 2 } }] } },
  { $sort: { createdAt: -1 } },
  { $limit: 5 },
  { $lookup: { from: "customers", localField: "customer._id", foreignField: "_id", as: "c" } },
  { $project: { _id: 0, rating: 1, title: 1, "customer.name": 1,
                city: { $first: { $first: "$c.addresses.city" } } } }
]).toArray());
