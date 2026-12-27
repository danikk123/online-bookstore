// Create indexes that support the ranked bookstore workload.
// Run AFTER importing the generated documents:
// mongosh "$MONGODB_URI" --file schema/create_indexes.js
// This script is idempotent: re-running it keeps the same named indexes.

db = db.getSiblingDB("bookstore");

// Book page and checkout lookup; catalogue filtering and author pages.
db.books.createIndex({ isbn: 1 }, { unique: true, name: "uq_books_isbn" });
db.books.createIndex({ categories: 1, soldCount: -1 }, { name: "ix_books_category_sales" });
db.books.createIndex({ "authors._id": 1, ratingAvg: -1 }, { name: "ix_books_author_rating" });
db.books.createIndex({ stock: 1, soldCount: -1 }, { name: "ix_books_stock_sales" });

// Sign-in and cart operations use the unique customer e-mail.
db.customers.createIndex({ email: 1 }, { unique: true, name: "uq_customers_email" });

// Order history, staff status queue, order-to-book lookup and unique order number.
db.orders.createIndex({ orderNo: 1 }, { unique: true, name: "uq_orders_order_no" });
db.orders.createIndex({ customerId: 1, createdAt: -1 }, { name: "ix_orders_customer_date" });
db.orders.createIndex({ status: 1, createdAt: 1 }, { name: "ix_orders_status_date" });
db.orders.createIndex({ "items.bookId": 1, status: 1, customerId: 1 }, { name: "ix_orders_book_status_customer" });

// Full review history and the one-review-per-customer-per-book rule.
db.reviews.createIndex({ bookId: 1, createdAt: -1 }, { name: "ix_reviews_book_date" });
db.reviews.createIndex({ bookId: 1, "customer._id": 1 },
  { unique: true, name: "uq_reviews_customer_book" });

print("Created or confirmed 11 workload indexes.");
