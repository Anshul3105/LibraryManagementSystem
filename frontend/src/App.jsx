import React, { useState, useEffect } from 'react';
import Dashboard from './components/Dashboard';
import Books from './components/Books';
import Members from './components/Members';
import Transactions from './components/Transactions';

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [books, setBooks] = useState([]);
  const [members, setMembers] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [stats, setStats] = useState({
    totalBooks: 0,
    totalCopies: 0,
    totalMembers: 0,
    activeLoans: 0,
    totalFines: 0,
    categories: [],
    mostBorrowed: []
  });
  const [dbStatus, setDbStatus] = useState({ mysql: false, storage: 'Checking...' });
  const [searchVal, setSearchVal] = useState('');
  const [notification, setNotification] = useState(null);

  // Auto-clear notification after 4 seconds
  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => setNotification(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [notification]);

  // Fetch functions
  const showNotification = (message, type = 'success') => {
    setNotification({ message, type });
  };

  const fetchDbStatus = async () => {
    try {
      const res = await fetch('/api/db-status');
      const data = await res.json();
      setDbStatus(data);
    } catch (err) {
      console.error("Failed to fetch database status:", err);
      setDbStatus({ mysql: false, storage: 'Error connecting' });
    }
  };

  const fetchStats = async () => {
    try {
      const res = await fetch('/api/stats');
      const data = await res.json();
      setStats(data);
    } catch (err) {
      console.error("Failed to fetch statistics:", err);
    }
  };

  const fetchBooks = async (query = '') => {
    try {
      const res = await fetch(`/api/books?search=${encodeURIComponent(query)}`);
      const data = await res.json();
      setBooks(data);
    } catch (err) {
      console.error("Failed to fetch books:", err);
    }
  };

  const fetchMembers = async () => {
    try {
      const res = await fetch('/api/members');
      const data = await res.json();
      setMembers(data);
    } catch (err) {
      console.error("Failed to fetch members:", err);
    }
  };

  const fetchTransactions = async () => {
    try {
      const res = await fetch('/api/transactions');
      const data = await res.json();
      setTransactions(data);
    } catch (err) {
      console.error("Failed to fetch transactions:", err);
    }
  };

  // Initial load
  useEffect(() => {
    fetchDbStatus();
    fetchStats();
    fetchBooks('');
    fetchMembers();
    fetchTransactions();
  }, []);

  // Sync books list on search change
  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      fetchBooks(searchVal);
    }, 300); // 300ms debounce
    return () => clearTimeout(delayDebounceFn);
  }, [searchVal]);

  // CRUD Trigger Operations
  const handleAddBook = async (bookData) => {
    const res = await fetch('/api/books', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(bookData)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Failed to add book.");
    
    showNotification(`Book "${data.title}" added successfully!`);
    fetchBooks(searchVal);
    fetchStats();
  };

  const handleUpdateCopies = async (book_id, total_copies) => {
    const res = await fetch(`/api/books/${book_id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ total_copies })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Failed to update copies.");
    
    showNotification(`Updated inventory copies.`);
    fetchBooks(searchVal);
    fetchStats();
  };

  const handleDeleteBook = async (book_id) => {
    try {
      const res = await fetch(`/api/books/${book_id}`, {
        method: 'DELETE'
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to delete book.");
      
      showNotification(`Book deleted successfully.`);
      fetchBooks(searchVal);
      fetchStats();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleAddMember = async (memberData) => {
    const res = await fetch('/api/members', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(memberData)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Failed to register member.");
    
    showNotification(`Registered member "${data.name}"!`);
    fetchMembers();
    fetchStats();
  };

  const handleDeleteMember = async (member_id) => {
    try {
      const res = await fetch(`/api/members/${member_id}`, {
        method: 'DELETE'
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to delete member.");
      
      showNotification(`Member unregistered successfully.`);
      fetchMembers();
      fetchStats();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleIssueBook = async (member_id, book_id) => {
    const res = await fetch('/api/transactions/issue', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ member_id, book_id })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Failed to issue book.");

    showNotification(`Book issued successfully!`);
    fetchTransactions();
    fetchBooks(searchVal);
    fetchStats();
  };

  const handleReturnBook = async (transaction_id) => {
    try {
      const res = await fetch('/api/transactions/return', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transaction_id })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to return book.");

      if (data.fine > 0) {
        showNotification(`Book returned. Overdue fine: ₹${data.fine.toFixed(2)}`, 'error');
      } else {
        showNotification(`Book returned successfully with zero fine!`);
      }
      fetchTransactions();
      fetchBooks(searchVal);
      fetchStats();
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div className="app-container">
      {/* Header bar */}
      <header className="app-header">
        <div className="brand">
          <svg className="brand-icon" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m16 6 4 14H4L8 6Z"/><path d="M12 6V2"/><path d="M9 22v-4h6v4"/></svg>
          <span>Anshul's <span className="brand-accent">Library</span></span>
        </div>

        {/* Tab navigation */}
        <nav className="nav-links">
          <button 
            className={`nav-btn ${activeTab === 'dashboard' ? 'active' : ''}`}
            onClick={() => setActiveTab('dashboard')}
          >
            Dashboard
          </button>
          <button 
            className={`nav-btn ${activeTab === 'books' ? 'active' : ''}`}
            onClick={() => setActiveTab('books')}
          >
            Books Inventory
          </button>
          <button 
            className={`nav-btn ${activeTab === 'members' ? 'active' : ''}`}
            onClick={() => setActiveTab('members')}
          >
            Members List
          </button>
          <button 
            className={`nav-btn ${activeTab === 'transactions' ? 'active' : ''}`}
            onClick={() => setActiveTab('transactions')}
          >
            Transactions
          </button>
        </nav>

        {/* DB Connection Badge */}
        <div className={`db-badge ${!dbStatus.mysql ? 'fallback' : ''}`} title={`Storage system active: ${dbStatus.storage}`}>
          <span className="db-status-dot"></span>
          <span>{dbStatus.mysql ? 'MySQL Live' : 'JSON Storage'}</span>
        </div>
      </header>

      {/* Main layout */}
      <main className="app-main">
        {/* Notification Toast */}
        {notification && (
          <div className={`notification ${notification.type}`}>
            <span style={{ marginRight: '0.5rem' }}>
              {notification.type === 'success' ? '✓' : '⚠'}
            </span>
            {notification.message}
          </div>
        )}

        {/* Render Active View */}
        {activeTab === 'dashboard' && <Dashboard stats={stats} />}
        {activeTab === 'books' && (
          <Books 
            books={books} 
            searchVal={searchVal} 
            setSearchVal={setSearchVal}
            onAddBook={handleAddBook}
            onUpdateCopies={handleUpdateCopies}
            onDeleteBook={handleDeleteBook}
          />
        )}
        {activeTab === 'members' && (
          <Members 
            members={members} 
            onAddMember={handleAddMember}
            onDeleteMember={handleDeleteMember}
          />
        )}
        {activeTab === 'transactions' && (
          <Transactions 
            transactions={transactions}
            books={books}
            members={members}
            onIssueBook={handleIssueBook}
            onReturnBook={handleReturnBook}
          />
        )}
      </main>
    </div>
  );
}
