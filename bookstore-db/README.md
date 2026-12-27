# Online Bookstore Database (MongoDB)

Advanced Databases (NoSQL), 2026-27. Assignment 3 and Midterm Project.
Author: Danial Kabduluakhit (solo), group BDA-2510.

## Tools and versions

| Tool | Version used |
|---|---|
| MongoDB Community Server (or Atlas M0) | 8.0 |
| mongosh | 2.x |
| MongoDB Database Tools (`mongoimport`) | 100.13 |
| Python | 3.12 or newer |
| Python packages | `pymongo 4.20.3`, `Faker 40.83.0` (see `requirements.txt`) |

## Rebuild the database, command by command

All commands run from the repository root, with an empty (or disposable) MongoDB instance.
**Warning:** step 3 drops the five bookstore collections before creating them.

1. Install the Python packages:

       python -m venv .venv
       source .venv/bin/activate          # Windows: .venv\Scripts\activate
       pip install -r requirements.txt

2. Set the connection string (local server by default; for Atlas paste your own string).
   Never commit the real one.

       export MONGODB_URI="mongodb://127.0.0.1:27017"
       # Windows PowerShell:  $env:MONGODB_URI="mongodb://127.0.0.1:27017"

   In PowerShell write `$env:MONGODB_URI` wherever the commands below say `"$MONGODB_URI"`.

3. Create the collections and validators (this is a destructive reset):

       mongosh "$MONGODB_URI" --file schema/create_collections.js

4. Generate the data (seeded: the same files every time; they are also committed):

       python data/generate.py

5. Import four collections with `mongoimport`:

       mongoimport --uri "$MONGODB_URI" --db bookstore --collection authors   --file data/authors.json   --jsonArray
       mongoimport --uri "$MONGODB_URI" --db bookstore --collection books     --file data/books.json     --jsonArray
       mongoimport --uri "$MONGODB_URI" --db bookstore --collection customers --file data/customers.json --jsonArray
       mongoimport --uri "$MONGODB_URI" --db bookstore --collection reviews   --file data/reviews.json   --jsonArray

6. Load orders with `insertMany`:

       python data/load_orders.py

   Expected: authors 200, books 600, customers 800, orders 3000, reviews 1413.

7. Create the workload indexes (run after importing all five collections):

       mongosh "$MONGODB_URI" --file schema/create_indexes.js

8. Check references, book rating summaries and order totals (all counts should be 0):

       mongosh "$MONGODB_URI" --file queries/midterm/check_references.js

9. See the validator reject a bad insert:

       mongosh "$MONGODB_URI" --file schema/rejected_insert.js

10. Run the queries, in order (`qNN` implements workload operation NN):

       mongosh "$MONGODB_URI" --file queries/midterm/q01_book_page.js
       mongosh "$MONGODB_URI" --file queries/midterm/q02_browse_catalogue.js
       mongosh "$MONGODB_URI" --file queries/midterm/q03_place_order.js
       mongosh "$MONGODB_URI" --file queries/midterm/q04_my_orders.js
       mongosh "$MONGODB_URI" --file queries/midterm/q05_update_cart.js
       mongosh "$MONGODB_URI" --file queries/midterm/q06_order_status.js
       mongosh "$MONGODB_URI" --file queries/midterm/q07_leave_review.js
       mongosh "$MONGODB_URI" --file queries/midterm/q08_book_reviews.js
       mongosh "$MONGODB_URI" --file queries/midterm/q09_author_page.js
       mongosh "$MONGODB_URI" --file queries/midterm/q10_new_books_low_stock.js
       mongosh "$MONGODB_URI" --file queries/midterm/q11_rename_author.js
       mongosh "$MONGODB_URI" --file queries/midterm/q12_moderation_cleanup.js

   q03, q05, q06, q07, q10, q11 and q12 change data. Repeat steps 3-6, then step 7, to return to the initial state.

11. Run the application (one read, one write):

        python app/bookstore.py show 9786010000001
        python app/bookstore.py order demo.customer@example.com 9786010000001 1

## Layout

    docs/a3/          ERD and CRD (images, sources in src/), Assignment 3 report
    docs/midterm/     midterm report, slides, UML diagrams, final CRD
    data/             generator, loader, JSON files, samples/
    schema/           validators and the rejected-insert demo
    queries/midterm/  q01-q12 and the reference check
    app/              Python client

All data is synthetic; names and e-mail addresses are invented. The query scripts include guards for missing seed records. The order and review workflows use compensating updates; they are not a substitute for a multi-document transaction. For strict atomicity across books and orders/reviews, run MongoDB as a replica set and use a session transaction.
