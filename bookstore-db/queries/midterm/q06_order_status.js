// Operation 6. Ship the oldest paid order and append one status-history entry.
db = db.getSiblingDB("bookstore");

const cursor = db.orders.find({ status: "paid" })
  .sort({ createdAt: 1 }).limit(1);
if (!cursor.hasNext()) {
  print("There are no paid orders to ship.");
} else {
  const order = cursor.next();
  const updated = db.orders.updateOne(
    { _id: order._id, status: "paid" },
    { $set: { status: "shipped" },
      $push: { statusHistory: { status: "shipped", at: new Date() } } },
    { writeConcern: { w: "majority" } });

  if (updated.modifiedCount !== 1) {
    print("The order status changed before this update; no duplicate shipment was recorded.");
  }
  printjson(db.orders.findOne(
    { _id: order._id },
    { _id: 0, orderNo: 1, status: 1, statusHistory: 1 }));
}
