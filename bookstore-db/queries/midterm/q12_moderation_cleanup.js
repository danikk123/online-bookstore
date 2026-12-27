// Operation 12. Delete one review, rebuild the book's computed subset/ratings,
// then purge cancelled orders older than the retention date.
db = db.getSiblingDB("bookstore");

const book = db.books.findOne({ isbn: "9786010000001" }, { _id: 1 });
if (!book) throw new Error("Moderation target book was not found");

const bad = db.reviews.find({ bookId: book._id })
  .sort({ rating: 1, createdAt: 1 }).limit(1).toArray()[0];
if (bad) {
  printjson(db.reviews.deleteOne({ _id: bad._id }));

  const reviews = db.reviews.find({ bookId: book._id })
    .sort({ createdAt: -1 }).toArray();
  const ratingSum = reviews.reduce((sum, review) => sum + review.rating, 0);

  db.books.updateOne({ _id: book._id }, { $set: {
    ratingCount: reviews.length,
    ratingSum,
    ratingAvg: reviews.length ? Math.round(ratingSum / reviews.length * 100) / 100 : 0,
    latestReviews: reviews.slice(0, 5).map(review => ({
      reviewId: review._id, customerName: review.customer.name, rating: review.rating,
      title: review.title || "", createdAt: review.createdAt
    }))
  } });
} else {
  print("There are no reviews for the selected book.");
}

printjson(db.books.findOne(
  { _id: book._id },
  { _id: 0, ratingCount: 1, ratingAvg: 1 }));

printjson(db.orders.deleteMany({
  status: "cancelled",
  createdAt: { $lt: new Date("2026-03-01T00:00:00Z") }
}));
