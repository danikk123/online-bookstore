// Operation 3. Reserve stock for a multi-book order, then insert one order document.
// Each stock decrement is atomic. If a later step fails before a successful insert,
// earlier decrements are compensated. A replica-set transaction is still needed to
// make the reservation and order insert fully atomic across collections.
db = db.getSiblingDB("bookstore");

const customer = db.customers.findOne(
  { email: "demo.customer@example.com" },
  { _id: 1, addresses: 1 });
if (!customer) throw new Error("Demo customer was not found");

const address = customer.addresses.find(a => a.isDefault) || customer.addresses[0];
if (!address) throw new Error("The customer has no delivery address");

const wanted = [
  { isbn: "9786010000001", quantity: 2 },
  { isbn: "9786010000002", quantity: 1 }
];
const reserved = [];
let insertConfirmed = false;

try {
  for (const request of wanted) {
    if (!Number.isInteger(request.quantity) || request.quantity < 1 || request.quantity > 10) {
      throw new Error("Quantity must be an integer from 1 to 10");
    }

    const book = db.books.findOne(
      { isbn: request.isbn },
      { _id: 1, title: 1, price: 1 });
    if (!book) throw new Error("Book not found: " + request.isbn);

    const update = db.books.updateOne(
      { _id: book._id, stock: { $gte: request.quantity } },
      { $inc: { stock: -request.quantity, soldCount: request.quantity } });
    if (update.modifiedCount !== 1) {
      throw new Error("Not enough stock for " + book.title);
    }

    reserved.push({
      bookId: book._id, title: book.title, price: book.price,
      quantity: request.quantity
    });
  }

  const now = new Date();
  const order = {
    orderNo: "ORD-" + now.getTime(),
    customerId: customer._id,
    items: reserved,
    total: reserved.reduce((sum, item) => sum + item.price * item.quantity, 0),
    status: "new",
    statusHistory: [{ status: "new", at: now }],
    shippingAddress: { city: address.city, street: address.street, postalCode: address.postalCode },
    paymentMethod: "kaspi",
    createdAt: now
  };

  const result = db.orders.insertOne(order, { writeConcern: { w: "majority" } });
  insertConfirmed = true;
  printjson(result);
  printjson(db.orders.findOne(
    { _id: result.insertedId },
    { _id: 0, orderNo: 1, items: 1, total: 1, status: 1 }));
} catch (error) {
  if (!insertConfirmed) {
    let rollbackFailed = false;
    for (const item of reserved) {
      const rollback = db.books.updateOne(
        { _id: item.bookId },
        { $inc: { stock: item.quantity, soldCount: -item.quantity } });
      if (rollback.modifiedCount !== 1) rollbackFailed = true;
    }
    if (rollbackFailed) {
      print("WARNING: at least one stock compensation did not complete; reconcile stock manually.");
    } else {
      print("Order was not inserted; completed stock reservations were reverted.");
    }
  }
  throw error;
}
