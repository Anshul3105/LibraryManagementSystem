import React from 'react';

export default function Dashboard({ stats }) {
  const {
    totalBooks = 0,
    totalCopies = 0,
    totalMembers = 0,
    activeLoans = 0,
    totalFines = 0,
    categories = [],
    mostBorrowed = []
  } = stats;

  // Find maximum category count for scaling the visual progress bar
  const maxCategoryCount = categories.length > 0 
    ? Math.max(...categories.map(c => c.count)) 
    : 1;

  return (
    <div className="dashboard-grid tab-content">
      {/* 4 Metric Cards */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon blue">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1-2.5-2.5Z"/><path d="M6 6h10M6 10h10"/></svg>
          </div>
          <div className="stat-info">
            <span className="stat-value">{totalBooks}</span>
            <span className="stat-label">Unique Books ({totalCopies} copies)</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon purple">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
          </div>
          <div className="stat-info">
            <span className="stat-value">{totalMembers}</span>
            <span className="stat-label">Registered Members</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon teal">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12a9 9 0 0 1 15-6.7L21 8M21 3v5h-5M21 12a9 9 0 0 1-15 6.7L3 16M3 21v-5h5"/></svg>
          </div>
          <div className="stat-info">
            <span className="stat-value">{activeLoans}</span>
            <span className="stat-label">Active Loans (Issued)</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon amber">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
          </div>
          <div className="stat-info">
            <span className="stat-value">₹{totalFines.toFixed(2)}</span>
            <span className="stat-label">Total Overdue Fines</span>
          </div>
        </div>
      </div>

      {/* Visual Analytics */}
      <div className="dashboard-visuals">
        {/* Category breakdown (Custom Bar visualizer) */}
        <div className="chart-card">
          <h3 className="card-title">
            <span>Books by Category</span>
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="9"/><rect x="14" y="3" width="7" height="5"/><rect x="14" y="12" width="7" height="9"/><rect x="3" y="16" width="7" height="5"/></svg>
          </h3>
          <div className="category-breakdown">
            {categories.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', textAlign: 'center', padding: '1rem' }}>
                No category data available.
              </p>
            ) : (
              categories.map((cat, idx) => {
                const widthPercent = Math.max(10, (cat.count / maxCategoryCount) * 100);
                return (
                  <div key={idx} className="category-bar-wrapper">
                    <div className="category-bar-info">
                      <span className="category-name">{cat.category || 'Uncategorized'}</span>
                      <span className="category-count">
                        {cat.count} {cat.count === 1 ? 'book' : 'books'} ({cat.total_units} total copies)
                      </span>
                    </div>
                    <div className="category-bar-bg">
                      <div 
                        className="category-bar-fill" 
                        style={{ 
                          width: `${widthPercent}%`,
                          background: `linear-gradient(90deg, hsl(${200 + idx * 30}, 70%, 55%), hsl(${240 + idx * 30}, 80%, 65%))`
                        }}
                      ></div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Most Borrowed Books Ranking list */}
        <div className="chart-card">
          <h3 className="card-title">
            <span>Most Borrowed Rankings</span>
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="8" r="7"/><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"/></svg>
          </h3>
          <div className="rankings-list">
            {mostBorrowed.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', textAlign: 'center', padding: '1rem' }}>
                No borrow records found yet. Issue a book to start tracking rankings!
              </p>
            ) : (
              mostBorrowed.map((book, idx) => (
                <div key={idx} className="ranking-item">
                  <div className={`rank-badge ${book.rank_no === 1 ? 'rank-1' : book.rank_no === 2 ? 'rank-2' : book.rank_no === 3 ? 'rank-3' : 'rank-other'}`}>
                    {book.rank_no}
                  </div>
                  <div className="rank-title" title={book.title}>{book.title}</div>
                  <div className="rank-count">{book.borrow_count} borrow{book.borrow_count === 1 ? '' : 's'}</div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
