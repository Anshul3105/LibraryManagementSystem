import React, { useState } from 'react';

export default function Transactions({ transactions, books, members, onIssueBook, onReturnBook }) {
  const [showIssueModal, setShowIssueModal] = useState(false);
  const [issueData, setIssueData] = useState({
    member_id: '',
    book_id: ''
  });
  const [errorMsg, setErrorMsg] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setIssueData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    try {
      if (!issueData.member_id || !issueData.book_id) {
        throw new Error("Please select both a member and a book.");
      }
      await onIssueBook(issueData.member_id, issueData.book_id);
      setIssueData({ member_id: '', book_id: '' });
      setShowIssueModal(false);
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  // Filter books to only those available
  const availableBooks = books.filter(b => b.available_copies > 0);

  // Search filter for transactions
  const filteredTxs = transactions.filter(t => 
    t.member_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.book_title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.status.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="tab-content">
      {/* Header section with search and issue button */}
      <div className="section-header">
        <div className="search-bar">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input 
            type="text" 
            placeholder="Search logs by book, member..." 
            className="search-input"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        
        <button className="btn" onClick={() => { setErrorMsg(''); setShowIssueModal(true); }}>
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
          Issue Book
        </button>
      </div>

      {/* Transactions Table */}
      <div className="table-container">
        {filteredTxs.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📋</div>
            <h4 className="empty-state-title">No Transaction Records</h4>
            <p className="empty-state-desc">Borrow logs will appear here once you issue a book to a member.</p>
          </div>
        ) : (
          <table className="responsive-table">
            <thead>
              <tr>
                <th>Tx ID</th>
                <th>Book Title</th>
                <th>Member Name</th>
                <th>Issue Date</th>
                <th>Return Date</th>
                <th>Status</th>
                <th>Fine Charged</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredTxs.map((tx) => {
                // Formatted dates
                const issueDate = new Date(tx.issue_date).toLocaleDateString('en-IN', {
                  day: '2-digit', month: 'short', year: 'numeric'
                });
                const returnDate = tx.return_date 
                  ? new Date(tx.return_date).toLocaleDateString('en-IN', {
                      day: '2-digit', month: 'short', year: 'numeric'
                    })
                  : null;

                return (
                  <tr key={tx.transaction_id}>
                    <td><code>#{tx.transaction_id}</code></td>
                    <td className="text-highlight">{tx.book_title}</td>
                    <td>{tx.member_name}</td>
                    <td>{issueDate}</td>
                    <td>
                      {returnDate ? (
                        returnDate
                      ) : (
                        <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>Not Returned</span>
                      )}
                    </td>
                    <td>
                      <span className={`badge ${tx.status === 'RETURNED' ? 'success' : 'warning'}`}>
                        {tx.status}
                      </span>
                    </td>
                    <td>
                      {tx.fine > 0 ? (
                        <span className="badge danger">₹{tx.fine}</span>
                      ) : (
                        <span style={{ color: 'var(--text-muted)' }}>₹0.00</span>
                      )}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      {tx.status === 'ISSUED' && (
                        <button 
                          className="btn btn-secondary" 
                          style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem' }}
                          onClick={() => {
                            if (confirm(`Confirm return for "${tx.book_title}" from "${tx.member_name}"?`)) {
                              onReturnBook(tx.transaction_id);
                            }
                          }}
                        >
                          Return Book
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Issue Book Modal */}
      {showIssueModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Issue Book to Member</h3>
              <button className="modal-close" onClick={() => setShowIssueModal(false)}>×</button>
            </div>
            
            {errorMsg && (
              <div className="notification error" style={{ padding: '0.6rem 0.9rem', fontSize: '0.85rem' }}>
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleFormSubmit}>
              <div className="form-group">
                <label className="form-label">Select Member *</label>
                {members.length === 0 ? (
                  <p style={{ color: 'var(--danger)', fontSize: '0.85rem' }}>
                    No registered members. Please register a member first.
                  </p>
                ) : (
                  <select 
                    name="member_id" 
                    required 
                    className="form-input form-select"
                    value={issueData.member_id}
                    onChange={handleInputChange}
                  >
                    <option value="">-- Select Member --</option>
                    {members.map(m => (
                      <option key={m.member_id} value={m.member_id}>
                        {m.name} (ID: {m.member_id} | {m.email})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="form-group">
                <label className="form-label">Select Book *</label>
                {availableBooks.length === 0 ? (
                  <p style={{ color: 'var(--danger)', fontSize: '0.85rem' }}>
                    No available books in stock. Please add books or return copies first.
                  </p>
                ) : (
                  <select 
                    name="book_id" 
                    required 
                    className="form-input form-select"
                    value={issueData.book_id}
                    onChange={handleInputChange}
                  >
                    <option value="">-- Select Book --</option>
                    {availableBooks.map(b => (
                      <option key={b.book_id} value={b.book_id}>
                        {b.title} (Available: {b.available_copies} / {b.total_copies})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowIssueModal(false)}>Cancel</button>
                <button 
                  type="submit" 
                  className="btn"
                  disabled={members.length === 0 || availableBooks.length === 0}
                >
                  Confirm Issue
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
