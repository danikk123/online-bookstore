// Operation 11. An author's name is corrected. The name is copied into books
// (Extended Reference), so the author AND every one of their books must change.
// Both steps set a fixed value: if step 2 fails, running the script again repairs it.
db = db.getSiblingDB("bookstore");

const book = db.books.findOne({ isbn: "9786010000001" }, { authors: 1 });
if (!book || !book.authors.length) throw new Error("No author reference was found");
const authorId = book.authors[0]._id;
const author = db.authors.findOne({ _id: authorId });
if (!author) throw new Error("Author reference is broken");
const newName = author.name.replace(/ \(updated\)$/, "") + " (updated)";

printjson(db.authors.updateOne({ _id: authorId }, { $set: { name: newName } }));          // step 1
printjson(db.books.updateMany(                                                            // step 2
  { "authors._id": authorId },
  { $set: { "authors.$[a].name": newName } },
  { arrayFilters: [{ "a._id": authorId }] }));

printjson({ booksWithOldName: db.books.countDocuments(
  { authors: { $elemMatch: { _id: authorId, name: { $ne: newName } } } }) });
