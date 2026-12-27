// Operation 7. A customer with a delivered purchase leaves one review for a book.
// The unique index on {bookId, customer._id} prevents duplicate reviews.
// The review document and book summary are separate writes; a transaction is the
// production option when cross-collection atomicity is required.
db = db.getSiblingDB("bookstore");

const book = db.books.findOne({ isbn: "9786010000001" }, { _id: 1 });
if (!book) throw new Error("Review book was not found");

const reviewed = db.reviews.distinct("customer._id", { bookId: book._id });
const order = db.orders.findOne({
  "items.bookId": book._id,
  status: "delivered",
  customerId: { $nin: reviewed }
}, { customerId: 1 });
if (!order) throw new Error("No eligible delivered purchase without a review was found");

const customer = db.customers.findOne({ _id: order.customerId }, { _id: 1, name: 1 });
if (!customer) throw new Error("The purchaser reference is missing");

const review = {
  bookId: book._id,
  customer: { _id: customer._id, name: customer.name },
  rating: 5,
  title: "Excellent",
  text: "Arrived quickly and I could not put it down.",
  verifiedPurchase: true,
  createdAt: new Date()
};
const reviewId = db.reviews.insertOne(review, { writeConcern: { w: "majority" } }).insertedId;

const latest = {
  reviewId, customerName: customer.name, rating: review.rating,
  title: review.title, createdAt: review.createdAt
};

try {
  const result = db.books.updateOne(
    { _id: book._id },
    [
      { $set: {
        ratingSum: { $add: ["$ratingSum", review.rating] },
        ratingCount: { $add: ["$ratingCount", 1] },
        latestReviews: { $slice: [
          { $concatArrays: [[latest], { $ifNull: ["$latestReviews", []] }] }, 5
        ] }
      } },
      { $set: { ratingAvg: { $round: [{ $divide: ["$ratingSum", "$ratingCount"] }, 2] } } }
    ],
    { writeConcern: { w: "majority" } });

  if (result.matchedCount !== 1) {
    throw new Error("Book summary was not updated");
  }
} catch (error) {
  // Best-effort compensation; reconcile summaries with q12/check_references.js if needed.
  db.reviews.deleteOne({ _id: reviewId });
  throw error;
}

printjson(db.books.findOne(
  { _id: book._id },
  { _id: 0, title: 1, ratingAvg: 1, ratingCount: 1, latestReviews: { $slice: 2 } }));
