const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');

const JSON_DB_DIR = path.join(__dirname, 'data');
const JSON_DB_PATH = path.join(JSON_DB_DIR, 'db.json');

let useMySQL = true;
let pool = null;

// Mock / Initial seed data for JSON database
const initialData = {
  books: [
    { book_id: 1, title: "The Great Gatsby", author: "F. Scott Fitzgerald", isbn: "9780743273565", category: "Fiction", total_copies: 5, available_copies: 5 },
    { book_id: 2, title: "To Kill a Mockingbird", author: "Harper Lee", isbn: "9780061120084", category: "Fiction", total_copies: 3, available_copies: 3 },
    { book_id: 3, title: "A Brief History of Time", author: "Stephen Hawking", isbn: "9780553380163", category: "Science", total_copies: 2, available_copies: 2 }
  ],
  members: [
    { member_id: 1, name: "John Doe", email: "john@example.com", phone: "1234567890" },
    { member_id: 2, name: "Jane Smith", email: "jane@example.com", phone: "9876543210" }
  ],
  transactions: []
};

// Initialize JSON database
function initJsonDb() {
  if (!fs.existsSync(JSON_DB_DIR)) {
    fs.mkdirSync(JSON_DB_DIR, { recursive: true });
  }
  if (!fs.existsSync(JSON_DB_PATH)) {
    fs.writeFileSync(JSON_DB_PATH, JSON.stringify(initialData, null, 2), 'utf8');
    console.log("Initialized JSON fallback database with seed data.");
  }
}

// Read JSON database helper
function readJsonDb() {
  initJsonDb();
  try {
    const data = fs.readFileSync(JSON_DB_PATH, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    console.error("Failed to read JSON DB, returning empty database structure:", error);
    return { books: [], members: [], transactions: [] };
  }
}

// Write JSON database helper
function writeJsonDb(data) {
  try {
    fs.writeFileSync(JSON_DB_PATH, JSON.stringify(data, null, 2), 'utf8');
  } catch (error) {
    console.error("Failed to write to JSON DB:", error);
  }
}

// Initialize Database (attempts MySQL, falls back to JSON)
async function initDb() {
  const config = {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306'),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '0831',
    database: process.env.DB_NAME || 'library_db'
  };

  try {
    // Attempt connecting to MySQL (first connect without database to create it if it doesn't exist)
    const initConnection = await mysql.createConnection({
      host: config.host,
      port: config.port,
      user: config.user,
      password: config.password
    });

    console.log("Connected to MySQL server...");
    await initConnection.query(`CREATE DATABASE IF NOT EXISTS \`${config.database}\``);
    await initConnection.end();

    // Now initialize pool with the database
    pool = mysql.createPool({
      ...config,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0
    });

    // Test pool connection and create tables
    const connection = await pool.getConnection();
    console.log(`Connected to MySQL database: ${config.database}`);

    // Create Books Table
    await connection.query(`
      CREATE TABLE IF NOT EXISTS Books (
        book_id INT AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        author VARCHAR(255) NOT NULL,
        isbn VARCHAR(50) UNIQUE,
        category VARCHAR(100),
        total_copies INT DEFAULT 1,
        available_copies INT DEFAULT 1
      )
    `);

    // Create Members Table
    await connection.query(`
      CREATE TABLE IF NOT EXISTS Members (
        member_id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE,
        phone VARCHAR(20)
      )
    `);

    // Create Transactions Table
    await connection.query(`
      CREATE TABLE IF NOT EXISTS Transactions (
        transaction_id INT AUTO_INCREMENT PRIMARY KEY,
        member_id INT,
        book_id INT,
        issue_date DATE NOT NULL,
        return_date DATE,
        status VARCHAR(20) DEFAULT 'ISSUED',
        fine DOUBLE DEFAULT 0,
        FOREIGN KEY (member_id) REFERENCES Members(member_id) ON DELETE CASCADE,
        FOREIGN KEY (book_id) REFERENCES Books(book_id) ON DELETE CASCADE
      )
    `);

    // Seed MySQL if tables are empty
    const [booksCount] = await connection.query("SELECT COUNT(*) as count FROM Books");
    if (booksCount[0].count === 0) {
      console.log("Seeding MySQL database with initial data...");
      for (const b of initialData.books) {
        await connection.query("INSERT INTO Books (title, author, isbn, category, total_copies, available_copies) VALUES (?, ?, ?, ?, ?, ?)", 
          [b.title, b.author, b.isbn, b.category, b.total_copies, b.available_copies]);
      }
      for (const m of initialData.members) {
        await connection.query("INSERT INTO Members (name, email, phone) VALUES (?, ?, ?)", 
          [m.name, m.email, m.phone]);
      }
    }

    connection.release();
    useMySQL = true;
    console.log("MySQL Database tables verified and initialized successfully.");
  } catch (error) {
    console.warn("================================================================================");
    console.warn("WARNING: MySQL Connection Failed or Database could not be initialized.");
    console.warn("Reason:", error.message);
    console.warn("FALLING BACK TO LOCAL JSON DATABASE FILE:", JSON_DB_PATH);
    console.warn("================================================================================");
    useMySQL = false;
    initJsonDb();
  }
}

// Helper query function that routes appropriately
async function query(sql, params) {
  if (useMySQL && pool) {
    const [results] = await pool.execute(sql, params);
    return results;
  }
  throw new Error("Query execution called in MySQL mode, but MySQL is not active.");
}

// Database Actions Wrapper
const db = {
  isUsingMySQL: () => useMySQL,

  // --- Books ---
  async getBooks(search = '') {
    if (useMySQL) {
      if (search) {
        const sql = "SELECT * FROM Books WHERE title LIKE ? OR author LIKE ? OR category LIKE ? ORDER BY title ASC";
        const term = `%${search}%`;
        return await query(sql, [term, term, term]);
      } else {
        return await query("SELECT * FROM Books ORDER BY title ASC");
      }
    } else {
      const data = readJsonDb();
      if (!search) return data.books;
      const lower = search.toLowerCase();
      return data.books.filter(b => 
        b.title.toLowerCase().includes(lower) || 
        b.author.toLowerCase().includes(lower) || 
        b.category.toLowerCase().includes(lower)
      );
    }
  },

  async addBook({ title, author, isbn, category, total_copies }) {
    const copies = parseInt(total_copies) || 1;
    if (useMySQL) {
      try {
        const res = await query(
          "INSERT INTO Books (title, author, isbn, category, total_copies, available_copies) VALUES (?, ?, ?, ?, ?, ?)",
          [title, author, isbn, category, copies, copies]
        );
        return { book_id: res.insertId, title, author, isbn, category, total_copies: copies, available_copies: copies };
      } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') throw new Error("A book with this ISBN already exists.");
        throw err;
      }
    } else {
      const data = readJsonDb();
      if (data.books.some(b => b.isbn === isbn)) {
        throw new Error("A book with this ISBN already exists.");
      }
      const newId = data.books.reduce((max, b) => b.book_id > max ? b.book_id : max, 0) + 1;
      const newBook = { book_id: newId, title, author, isbn, category, total_copies: copies, available_copies: copies };
      data.books.push(newBook);
      writeJsonDb(data);
      return newBook;
    }
  },

  async updateBookCopies(book_id, total_copies) {
    const newTotal = parseInt(total_copies);
    if (useMySQL) {
      // Fetch original book to adjust available copies
      const books = await query("SELECT * FROM Books WHERE book_id = ?", [book_id]);
      if (books.length === 0) throw new Error("Book not found.");
      const book = books[0];
      const diff = newTotal - book.total_copies;
      const newAvailable = book.available_copies + diff;
      if (newAvailable < 0) throw new Error("Cannot decrease copies lower than currently issued books.");

      await query("UPDATE Books SET total_copies = ?, available_copies = ? WHERE book_id = ?", [newTotal, newAvailable, book_id]);
      return { ...book, total_copies: newTotal, available_copies: newAvailable };
    } else {
      const data = readJsonDb();
      const index = data.books.findIndex(b => b.book_id === parseInt(book_id));
      if (index === -1) throw new Error("Book not found.");
      const book = data.books[index];
      const diff = newTotal - book.total_copies;
      const newAvailable = book.available_copies + diff;
      if (newAvailable < 0) throw new Error("Cannot decrease copies lower than currently issued books.");

      book.total_copies = newTotal;
      book.available_copies = newAvailable;
      writeJsonDb(data);
      return book;
    }
  },

  async deleteBook(book_id) {
    if (useMySQL) {
      // Check if book has pending transactions
      const txs = await query("SELECT COUNT(*) as count FROM Transactions WHERE book_id = ? AND status = 'ISSUED'", [book_id]);
      if (txs[0].count > 0) {
        throw new Error("Cannot delete book. It is currently issued to a member.");
      }
      await query("DELETE FROM Books WHERE book_id = ?", [book_id]);
      return { success: true };
    } else {
      const data = readJsonDb();
      const activeTxs = data.transactions.filter(t => t.book_id === parseInt(book_id) && t.status === 'ISSUED');
      if (activeTxs.length > 0) {
        throw new Error("Cannot delete book. It is currently issued to a member.");
      }
      data.books = data.books.filter(b => b.book_id !== parseInt(book_id));
      // Clean up historic transactions
      data.transactions = data.transactions.filter(t => t.book_id !== parseInt(book_id));
      writeJsonDb(data);
      return { success: true };
    }
  },

  // --- Members ---
  async getMembers() {
    if (useMySQL) {
      return await query("SELECT * FROM Members ORDER BY name ASC");
    } else {
      const data = readJsonDb();
      return data.members.sort((a, b) => a.name.localeCompare(b.name));
    }
  },

  async addMember({ name, email, phone }) {
    if (useMySQL) {
      try {
        const res = await query(
          "INSERT INTO Members (name, email, phone) VALUES (?, ?, ?)",
          [name, email, phone]
        );
        return { member_id: res.insertId, name, email, phone };
      } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') throw new Error("A member with this email already exists.");
        throw err;
      }
    } else {
      const data = readJsonDb();
      if (data.members.some(m => m.email === email)) {
        throw new Error("A member with this email already exists.");
      }
      const newId = data.members.reduce((max, m) => m.member_id > max ? m.member_id : max, 0) + 1;
      const newMember = { member_id: newId, name, email, phone };
      data.members.push(newMember);
      writeJsonDb(data);
      return newMember;
    }
  },

  async deleteMember(member_id) {
    if (useMySQL) {
      // Check for active transactions
      const txs = await query("SELECT COUNT(*) as count FROM Transactions WHERE member_id = ? AND status = 'ISSUED'", [member_id]);
      if (txs[0].count > 0) {
        throw new Error("Cannot delete member. They currently have active borrowed books.");
      }
      await query("DELETE FROM Members WHERE member_id = ?", [member_id]);
      return { success: true };
    } else {
      const data = readJsonDb();
      const activeTxs = data.transactions.filter(t => t.member_id === parseInt(member_id) && t.status === 'ISSUED');
      if (activeTxs.length > 0) {
        throw new Error("Cannot delete member. They currently have active borrowed books.");
      }
      data.members = data.members.filter(m => m.member_id !== parseInt(member_id));
      // Clean up historic transactions
      data.transactions = data.transactions.filter(t => t.member_id !== parseInt(member_id));
      writeJsonDb(data);
      return { success: true };
    }
  },

  // --- Transactions (Borrow / Return) ---
  async getTransactions() {
    if (useMySQL) {
      const sql = `
        SELECT t.*, m.name as member_name, b.title as book_title 
        FROM Transactions t
        JOIN Members m ON t.member_id = m.member_id
        JOIN Books b ON t.book_id = b.book_id
        ORDER BY t.transaction_id DESC
      `;
      return await query(sql);
    } else {
      const data = readJsonDb();
      return data.transactions.map(t => {
        const member = data.members.find(m => m.member_id === t.member_id);
        const book = data.books.find(b => b.book_id === t.book_id);
        return {
          ...t,
          member_name: member ? member.name : "Unknown Member",
          book_title: book ? book.title : "Unknown Book"
        };
      }).reverse(); // Latest transaction first
    }
  },

  async issueBook(member_id, book_id) {
    const mId = parseInt(member_id);
    const bId = parseInt(book_id);

    if (useMySQL) {
      const connection = await pool.getConnection();
      try {
        await connection.beginTransaction();

        // 1. Check if book exists and is available
        const [books] = await connection.query("SELECT * FROM Books WHERE book_id = ? FOR UPDATE", [bId]);
        if (books.length === 0) throw new Error("Book not found.");
        const book = books[0];
        if (book.available_copies <= 0) {
          throw new Error("No copies of this book are currently available.");
        }

        // 2. Check if member exists
        const [members] = await connection.query("SELECT * FROM Members WHERE member_id = ?", [mId]);
        if (members.length === 0) throw new Error("Member not found.");

        // 3. Create transaction record (status ISSUED, date CURDATE())
        await connection.query(
          "INSERT INTO Transactions (member_id, book_id, issue_date, status, fine) VALUES (?, ?, CURDATE(), 'ISSUED', 0)",
          [mId, bId]
        );

        // 4. Decrement available copies
        await connection.query(
          "UPDATE Books SET available_copies = available_copies - 1 WHERE book_id = ?",
          [bId]
        );

        await connection.commit();
        return { success: true, message: "Book issued successfully!" };
      } catch (err) {
        await connection.rollback();
        throw err;
      } finally {
        connection.release();
      }
    } else {
      const data = readJsonDb();
      const bookIndex = data.books.findIndex(b => b.book_id === bId);
      const member = data.members.find(m => m.member_id === mId);

      if (bookIndex === -1) throw new Error("Book not found.");
      if (!member) throw new Error("Member not found.");

      const book = data.books[bookIndex];
      if (book.available_copies <= 0) {
        throw new Error("No copies of this book are currently available.");
      }

      // Decrement copies
      book.available_copies -= 1;

      // Add transaction
      const newId = data.transactions.reduce((max, t) => t.transaction_id > max ? t.transaction_id : max, 0) + 1;
      const todayStr = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
      const newTx = {
        transaction_id: newId,
        member_id: mId,
        book_id: bId,
        issue_date: todayStr,
        return_date: null,
        status: "ISSUED",
        fine: 0
      };
      data.transactions.push(newTx);
      writeJsonDb(data);

      return { success: true, message: "Book issued successfully!" };
    }
  },

  async returnBook(transaction_id) {
    const txId = parseInt(transaction_id);

    if (useMySQL) {
      const connection = await pool.getConnection();
      try {
        await connection.beginTransaction();

        // 1. Get transaction and date difference
        const [txs] = await connection.query(
          "SELECT book_id, issue_date, status, DATEDIFF(CURDATE(), issue_date) as days_borrowed FROM Transactions WHERE transaction_id = ? FOR UPDATE",
          [txId]
        );

        if (txs.length === 0) throw new Error("Transaction not found.");
        const tx = txs[0];
        if (tx.status === 'RETURNED') throw new Error("Book has already been returned.");

        // 2. Calculate fine (exceeds 7 days: ₹5 per day)
        const days = tx.days_borrowed;
        let fine = 0;
        if (days > 7) {
          fine = (days - 7) * 5;
        }

        // 3. Update transaction record (status RETURNED, return_date CURDATE(), fine)
        await connection.query(
          "UPDATE Transactions SET return_date = CURDATE(), status = 'RETURNED', fine = ? WHERE transaction_id = ?",
          [fine, txId]
        );

        // 4. Increment available copies
        await connection.query(
          "UPDATE Books SET available_copies = available_copies + 1 WHERE book_id = ?",
          [tx.book_id]
        );

        await connection.commit();
        return { success: true, fine, message: "Book returned successfully!" };
      } catch (err) {
        await connection.rollback();
        throw err;
      } finally {
        connection.release();
      }
    } else {
      const data = readJsonDb();
      const txIndex = data.transactions.findIndex(t => t.transaction_id === txId);
      if (txIndex === -1) throw new Error("Transaction not found.");

      const tx = data.transactions[txIndex];
      if (tx.status === 'RETURNED') throw new Error("Book has already been returned.");

      // Calculate fine
      const issueDate = new Date(tx.issue_date);
      const today = new Date();
      // Difference in days
      const diffTime = Math.abs(today - issueDate);
      const days = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) - 1; // 0-indexed day difference

      let fine = 0;
      if (days > 7) {
        fine = (days - 7) * 5;
      }

      // Update tx
      const todayStr = today.toISOString().split('T')[0];
      tx.return_date = todayStr;
      tx.status = "RETURNED";
      tx.fine = fine;

      // Increment copies
      const bookIndex = data.books.findIndex(b => b.book_id === tx.book_id);
      if (bookIndex !== -1) {
        data.books[bookIndex].available_copies += 1;
      }

      writeJsonDb(data);
      return { success: true, fine, message: "Book returned successfully!" };
    }
  },

  // --- Dashboard Statistics & Visualizations ---
  async getStats() {
    if (useMySQL) {
      // 1. Core counters
      const [booksTotal] = await query("SELECT COUNT(*) as count, SUM(total_copies) as total_units FROM Books");
      const [membersCount] = await query("SELECT COUNT(*) as count FROM Members");
      const [activeLoans] = await query("SELECT COUNT(*) as count FROM Transactions WHERE status = 'ISSUED'");
      const [totalFines] = await query("SELECT SUM(fine) as sum FROM Transactions");

      // 2. Category breakdown
      const categories = await query(
        "SELECT category, COUNT(*) as count, SUM(total_copies) as total_units FROM Books GROUP BY category ORDER BY count DESC"
      );

      // 3. Most borrowed books ranking
      const borrowRankings = await query(`
        SELECT b.title, COUNT(*) as borrow_count,
        RANK() OVER (ORDER BY COUNT(*) DESC) as rank_no
        FROM Transactions t
        JOIN Books b ON t.book_id = b.book_id
        GROUP BY t.book_id
        LIMIT 5
      `);

      return {
        totalBooks: booksTotal[0].count || 0,
        totalCopies: parseInt(booksTotal[0].total_units) || 0,
        totalMembers: membersCount[0].count || 0,
        activeLoans: activeLoans[0].count || 0,
        totalFines: totalFines[0].sum || 0,
        categories: categories || [],
        mostBorrowed: borrowRankings || []
      };
    } else {
      const data = readJsonDb();
      // Core counters
      const totalBooks = data.books.length;
      const totalCopies = data.books.reduce((acc, b) => acc + b.total_copies, 0);
      const totalMembers = data.members.length;
      const activeLoans = data.transactions.filter(t => t.status === 'ISSUED').length;
      const totalFines = data.transactions.reduce((acc, t) => acc + (t.fine || 0), 0);

      // Category breakdown
      const catMap = {};
      data.books.forEach(b => {
        const cat = b.category || "Uncategorized";
        if (!catMap[cat]) catMap[cat] = { count: 0, total_copies: 0 };
        catMap[cat].count += 1;
        catMap[cat].total_copies += b.total_copies;
      });
      const categories = Object.keys(catMap).map(cat => ({
        category: cat,
        count: catMap[cat].count,
        total_units: catMap[cat].total_copies
      })).sort((a, b) => b.count - a.count);

      // Most borrowed
      const borrowMap = {};
      data.transactions.forEach(t => {
        if (!borrowMap[t.book_id]) borrowMap[t.book_id] = 0;
        borrowMap[t.book_id] += 1;
      });
      const sortedBorrows = Object.keys(borrowMap).map(bId => {
        const book = data.books.find(b => b.book_id === parseInt(bId));
        return {
          title: book ? book.title : "Deleted Book",
          borrow_count: borrowMap[bId]
        };
      }).sort((a, b) => b.borrow_count - a.borrow_count);

      const mostBorrowed = sortedBorrows.slice(0, 5).map((item, index, arr) => {
        // Calculate rank manually
        let rank_no = 1;
        if (index > 0 && item.borrow_count === arr[index - 1].borrow_count) {
          // simple ranking
          rank_no = 1; // standard ranking can be simplified here
        }
        // Let's just assign dense/simple rankings
        return {
          title: item.title,
          borrow_count: item.borrow_count,
          rank_no: index + 1
        };
      });

      return {
        totalBooks,
        totalCopies,
        totalMembers,
        activeLoans,
        totalFines,
        categories,
        mostBorrowed
      };
    }
  }
};

module.exports = {
  db,
  initDb
};
