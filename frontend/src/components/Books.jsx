import React, { useState } from 'react';

export default function Books({ books, searchVal, setSearchVal, onAddBook, onUpdateCopies, onDeleteBook }) {
  const [showAddModal, setShowAddModal] = useState(false);
  const [newBook, setNewBook] = useState({
    title: '',
    author: '',
    isbn: '',
    category: '',
    total_copies: 1
  });
  const [errorMsg, setErrorMsg] = useState('');

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setNewBook(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    try {
      if (!newBook.title || !newBook.author || !newBook.isbn) {
        throw new Error("Title, Author, and ISBN are required.");
      }
      await onAddBook(newBook);
      setNewBook({
        title: '',
        author: '',
        isbn: '',
        category: '',
        total_copies: 1
      });
      setShowAddModal(false);
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  const adjustCopies = async (book, delta) => {
    const targetCopies = book.total_copies + delta;
    if (targetCopies < 1) return;
    try {
      await onUpdateCopies(book.book_id, targetCopies);
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div className="tab-content">
      {/* Header section with search and add button */}
      <div className="section-header">
        <div className="search-bar">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input 
            type="text" 
            placeholder="Search by title, author or category..." 
            className="search-input"
            value={searchVal}
            onChange={(e) => setSearchVal(e.target.value)}
          />
        </div>
        
        <button className="btn" onClick={() => { setErrorMsg(''); setShowAddModal(true); }}>
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          Add New Book
        </button>
      </div>

      {/* Books Table */}
      <div className="table-container">
        {books.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📚</div>
            <h4 className="empty-state-title">No Books Found</h4>
            <p className="empty-state-desc">Try modifying your search or add a new book to the library.</p>
          </div>
        ) : (
          <table className="responsive-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Title</th>
                <th>Author</th>
                <th>ISBN</th>
                <th>Category</th>
                <th>Copies Available</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {books.map((book) => (
                <tr key={book.book_id}>
                  <td>{book.book_id}</td>
                  <td className="text-highlight">{book.title}</td>
                  <td>{book.author}</td>
                  <td><code>{book.isbn}</code></td>
                  <td>
                    <span className="tag">{book.category || 'General'}</span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <span className={`copy-badge ${book.available_copies === 0 ? 'low' : ''}`}>
                        {book.available_copies} / {book.total_copies}
                      </span>
                      {/* Plus / Minus Quick Editor */}
                      <button 
                        className="btn-icon edit" 
                        onClick={() => adjustCopies(book, 1)} 
                        title="Add Copy"
                      >
                        +
                      </button>
                      <button 
                        className="btn-icon delete" 
                        onClick={() => adjustCopies(book, -1)}
                        disabled={book.available_copies <= 0 || book.total_copies <= 1}
                        title="Remove Copy"
                        style={{ opacity: (book.available_copies <= 0 || book.total_copies <= 1) ? 0.3 : 1 }}
                      >
                        -
                      </button>
                    </div>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <div className="action-btns" style={{ justifyContent: 'flex-end' }}>
                      <button 
                        className="btn-icon delete" 
                        title="Delete Book"
                        onClick={() => {
                          if (confirm(`Are you sure you want to delete "${book.title}"?`)) {
                            onDeleteBook(book.book_id);
                          }
                        }}
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Add Book Modal */}
      {showAddModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Add New Book</h3>
              <button className="modal-close" onClick={() => setShowAddModal(false)}>×</button>
            </div>
            
            {errorMsg && (
              <div className="notification error" style={{ padding: '0.6rem 0.9rem', fontSize: '0.85rem' }}>
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleFormSubmit}>
              <div className="form-group">
                <label className="form-label">Book Title *</label>
                <input 
                  type="text" 
                  name="title" 
                  required
                  placeholder="e.g. The Hobbit"
                  className="form-input"
                  value={newBook.title}
                  onChange={handleInputChange}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Author *</label>
                <input 
                  type="text" 
                  name="author" 
                  required
                  placeholder="e.g. J.R.R. Tolkien"
                  className="form-input"
                  value={newBook.author}
                  onChange={handleInputChange}
                />
              </div>

              <div className="form-group">
                <label className="form-label">ISBN *</label>
                <input 
                  type="text" 
                  name="isbn" 
                  required
                  placeholder="e.g. 9780261102217"
                  className="form-input"
                  value={newBook.isbn}
                  onChange={handleInputChange}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Category</label>
                <input 
                  type="text" 
                  name="category" 
                  placeholder="e.g. Fantasy, Science, History"
                  className="form-input"
                  value={newBook.category}
                  onChange={handleInputChange}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Initial Copies</label>
                <input 
                  type="number" 
                  name="total_copies" 
                  min="1"
                  max="100"
                  className="form-input"
                  value={newBook.total_copies}
                  onChange={handleInputChange}
                />
              </div>

              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowAddModal(false)}>Cancel</button>
                <button type="submit" className="btn">Add Book</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
