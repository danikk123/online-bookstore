// Operation 4. A customer opens "My orders": the last 5 orders that were not cancelled.
db = db.getSiblingDB("bookstore");

const customer = db.customers.findOne({ email: "demo.customer@example.com" }, { _id: 1 });
if (!customer) throw new Error("Demo customer was not found");

printjson(db.orders.find(
  { customerId: customer._id, status: { $ne: "cancelled" } },
  { _id: 0, orderNo: 1, createdAt: 1, status: 1, total: 1, "items.title": 1, "items.quantity": 1 }
).sort({ createdAt: -1 }).limit(5).toArray());
