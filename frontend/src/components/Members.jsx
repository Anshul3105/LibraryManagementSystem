import React, { useState } from 'react';

export default function Members({ members, onAddMember, onDeleteMember }) {
  const [showAddModal, setShowAddModal] = useState(false);
  const [newMember, setNewMember] = useState({
    name: '',
    email: '',
    phone: ''
  });
  const [errorMsg, setErrorMsg] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setNewMember(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    try {
      if (!newMember.name || !newMember.email) {
        throw new Error("Name and Email are required.");
      }
      await onAddMember(newMember);
      setNewMember({ name: '', email: '', phone: '' });
      setShowAddModal(false);
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  // Search filter
  const filteredMembers = members.filter(m => 
    m.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    m.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (m.phone && m.phone.includes(searchTerm))
  );

  return (
    <div className="tab-content">
      {/* Header section with search and add button */}
      <div className="section-header">
        <div className="search-bar">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input 
            type="text" 
            placeholder="Search members by name, email..." 
            className="search-input"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        
        <button className="btn" onClick={() => { setErrorMsg(''); setShowAddModal(true); }}>
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="16" y1="11" x2="22" y2="11"/></svg>
          Register Member
        </button>
      </div>

      {/* Members Table */}
      <div className="table-container">
        {filteredMembers.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">👥</div>
            <h4 className="empty-state-title">No Members Registered</h4>
            <p className="empty-state-desc">Register a new member to allow them to borrow books.</p>
          </div>
        ) : (
          <table className="responsive-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Email Address</th>
                <th>Phone Number</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredMembers.map((member) => (
                <tr key={member.member_id}>
                  <td>{member.member_id}</td>
                  <td className="text-highlight">{member.name}</td>
                  <td><a href={`mailto:${member.email}`} style={{ color: 'var(--text-secondary)', textDecoration: 'none' }}>{member.email}</a></td>
                  <td>{member.phone || <span style={{ color: 'var(--text-muted)' }}>N/A</span>}</td>
                  <td style={{ textAlign: 'right' }}>
                    <div className="action-btns" style={{ justifyContent: 'flex-end' }}>
                      <button 
                        className="btn-icon delete" 
                        title="Delete Member"
                        onClick={() => {
                          if (confirm(`Are you sure you want to delete member "${member.name}"?`)) {
                            onDeleteMember(member.member_id);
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

      {/* Add Member Modal */}
      {showAddModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Register Library Member</h3>
              <button className="modal-close" onClick={() => setShowAddModal(false)}>×</button>
            </div>
            
            {errorMsg && (
              <div className="notification error" style={{ padding: '0.6rem 0.9rem', fontSize: '0.85rem' }}>
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleFormSubmit}>
              <div className="form-group">
                <label className="form-label">Full Name *</label>
                <input 
                  type="text" 
                  name="name" 
                  required
                  placeholder="e.g. John Doe"
                  className="form-input"
                  value={newMember.name}
                  onChange={handleInputChange}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Email Address *</label>
                <input 
                  type="email" 
                  name="email" 
                  required
                  placeholder="e.g. john@example.com"
                  className="form-input"
                  value={newMember.email}
                  onChange={handleInputChange}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Phone Number</label>
                <input 
                  type="text" 
                  name="phone" 
                  placeholder="e.g. 1234567890"
                  className="form-input"
                  value={newMember.phone}
                  onChange={handleInputChange}
                />
              </div>

              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowAddModal(false)}>Cancel</button>
                <button type="submit" className="btn">Register Member</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
