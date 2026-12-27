// Verify that every stored reference resolves and that order/book aggregates agree.
db = db.getSiblingDB("bookstore");

function countOrphans(collection, unwindPath, localField, targetCollection) {
  const pipeline = unwindPath ? [{ $unwind: "$" + unwindPath }] : [];
  pipeline.push(
    { $lookup: { from: targetCollection, localField, foreignField: "_id", as: "target" } },
    { $match: { target: { $size: 0 } } },
    { $count: "count" }
  );
  const result = db.getCollection(collection).aggregate(pipeline).toArray();
  const count = result.length ? result[0].count : 0;
  print(`${collection}.${localField} -> ${targetCollection}: ${count} orphans`);
  return count;
}

let orphanTotal = 0;
orphanTotal += countOrphans("books", "authors", "authors._id", "authors");
orphanTotal += countOrphans("books", "latestReviews", "latestReviews.reviewId", "reviews");
orphanTotal += countOrphans("customers", "cart", "cart.bookId", "books");
orphanTotal += countOrphans("orders", null, "customerId", "customers");
orphanTotal += countOrphans("orders", "items", "items.bookId", "books");
orphanTotal += countOrphans("reviews", null, "bookId", "books");
orphanTotal += countOrphans("reviews", null, "customer._id", "customers");

const incorrectBookStats = db.books.aggregate([
  { $lookup: { from: "reviews", localField: "_id", foreignField: "bookId", as: "sourceReviews" } },
  { $set: {
    expectedCount: { $size: "$sourceReviews" },
    expectedSum: { $sum: "$sourceReviews.rating" },
    expectedAvg: {
      $cond: [
        { $gt: [{ $size: "$sourceReviews" }, 0] },
        { $round: [{ $avg: "$sourceReviews.rating" }, 2] },
        0
      ]
    }
  } },
  { $match: { $expr: { $or: [
    { $ne: ["$ratingCount", "$expectedCount"] },
    { $ne: ["$ratingSum", "$expectedSum"] },
    { $ne: ["$ratingAvg", "$expectedAvg"] },
    { $gt: [{ $size: "$latestReviews" }, 5] }
  ] } } },
  { $count: "count" }
]).toArray();
const wrongBookStats = incorrectBookStats.length ? incorrectBookStats[0].count : 0;
print(`books with inconsistent rating totals/average or oversized review subset: ${wrongBookStats}`);

const wrongOrderTotals = db.orders.countDocuments({
  $expr: {
    $ne: [
      "$total",
      { $sum: { $map: {
        input: "$items", as: "item",
        in: { $multiply: ["$$item.price", "$$item.quantity"] }
      } } }
    ]
  }
});
print(`orders with a wrong total: ${wrongOrderTotals}`);

if (orphanTotal || wrongBookStats || wrongOrderTotals) {
  print("Data-quality check failed; review the counts above.");
} else {
  print("Data-quality check passed.");
}
