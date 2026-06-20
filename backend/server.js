require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { db, initDb } = require('./db');

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS for frontend dev server
app.use(cors());
app.use(express.json());

// Logger middleware
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

// Database status check
app.get('/api/db-status', (req, res) => {
  res.json({
    mysql: db.isUsingMySQL(),
    storage: db.isUsingMySQL() ? "MySQL Database" : "Local JSON File Fallback"
  });
});

// Get stats
app.get('/api/stats', async (req, res, next) => {
  try {
    const stats = await db.getStats();
    res.json(stats);
  } catch (error) {
    next(error);
  }
});

// --- Books Routes ---

// Get books with search filter
app.get('/api/books', async (req, res, next) => {
  try {
    const search = req.query.search || '';
    const books = await db.getBooks(search);
    res.json(books);
  } catch (error) {
    next(error);
  }
});

// Add book
app.post('/api/books', async (req, res, next) => {
  try {
    const { title, author, isbn, category, total_copies } = req.body;
    if (!title || !author || !isbn) {
      return res.status(400).json({ error: "Title, Author, and ISBN are required." });
    }
    const newBook = await db.addBook({ title, author, isbn, category, total_copies });
    res.status(201).json(newBook);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Update book copies
app.put('/api/books/:id', async (req, res, next) => {
  try {
    const { total_copies } = req.body;
    if (total_copies === undefined || total_copies === null) {
      return res.status(400).json({ error: "total_copies is required." });
    }
    const updatedBook = await db.updateBookCopies(req.params.id, total_copies);
    res.json(updatedBook);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Delete book
app.delete('/api/books/:id', async (req, res, next) => {
  try {
    const result = await db.deleteBook(req.params.id);
    res.json(result);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// --- Members Routes ---

// Get members
app.get('/api/members', async (req, res, next) => {
  try {
    const members = await db.getMembers();
    res.json(members);
  } catch (error) {
    next(error);
  }
});

// Add member
app.post('/api/members', async (req, res, next) => {
  try {
    const { name, email, phone } = req.body;
    if (!name || !email) {
      return res.status(400).json({ error: "Name and Email are required." });
    }
    const newMember = await db.addMember({ name, email, phone });
    res.status(201).json(newMember);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Delete member
app.delete('/api/members/:id', async (req, res, next) => {
  try {
    const result = await db.deleteMember(req.params.id);
    res.json(result);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// --- Transactions Routes ---

// Get transactions
app.get('/api/transactions', async (req, res, next) => {
  try {
    const transactions = await db.getTransactions();
    res.json(transactions);
  } catch (error) {
    next(error);
  }
});

// Issue book
app.post('/api/transactions/issue', async (req, res, next) => {
  try {
    const { member_id, book_id } = req.body;
    if (!member_id || !book_id) {
      return res.status(400).json({ error: "member_id and book_id are required." });
    }
    const result = await db.issueBook(member_id, book_id);
    res.json(result);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Return book
app.post('/api/transactions/return', async (req, res, next) => {
  try {
    const { transaction_id } = req.body;
    if (!transaction_id) {
      return res.status(400).json({ error: "transaction_id is required." });
    }
    const result = await db.returnBook(transaction_id);
    res.json(result);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error("Unhandled Route Error:", err.stack);
  res.status(500).json({ error: err.message || "Internal Server Error" });
});

// Initialize database and start listening
(async () => {
  await initDb();
  app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
})();
