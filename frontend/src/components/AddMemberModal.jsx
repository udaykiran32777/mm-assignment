import React, { useState, useEffect, useCallback } from 'react';
import { X, UserPlus, Users, Search, Check, Shield, User } from 'lucide-react';
import api from '../services/api';
import { useToast } from './Toast';

export const AddMemberModal = ({ isOpen, onClose, projectId, onMemberAdded }) => {
  const [availableUsers, setAvailableUsers] = useState([]);
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [selectedRoles, setSelectedRoles] = useState({}); // user_id -> role
  const [fetchingUsers, setFetchingUsers] = useState(false);
  const [addingUserId, setAddingUserId] = useState(null);

  // Manual Email Form State
  const [email, setEmail] = useState('');
  const [manualRole, setManualRole] = useState('member');
  const [manualLoading, setManualLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('existing'); // 'existing' | 'manual'

  const { addToast } = useToast();

  const fetchAvailableUsers = useCallback(async () => {
    if (!projectId) return;
    setFetchingUsers(true);
    try {
      const res = await api.get(`/projects/${projectId}/available-users`);
      setAvailableUsers(res.data.users);
      // Initialize default role mapping
      const initialRoles = {};
      res.data.users.forEach((u) => {
        initialRoles[u.user_id] = u.role || 'member';
      });
      setSelectedRoles(initialRoles);
    } catch (err) {
      addToast(err.message || 'Failed to fetch platform users', 'error');
    } finally {
      setFetchingUsers(false);
    }
  }, [projectId, addToast]);

  useEffect(() => {
    if (isOpen) {
      fetchAvailableUsers();
    }
  }, [isOpen, fetchAvailableUsers]);

  if (!isOpen) return null;

  const handleAddDirectUser = async (targetUser) => {
    const roleToAdd = selectedRoles[targetUser.user_id] || 'member';
    setAddingUserId(targetUser.user_id);
    try {
      const res = await api.post(`/projects/${projectId}/members`, {
        email: targetUser.email,
        role: roleToAdd
      });
      addToast(res.data.message || `${targetUser.name} added to project!`, 'success');
      onMemberAdded();
      fetchAvailableUsers();
    } catch (err) {
      addToast(err.message || 'Failed to add member', 'error');
    } finally {
      setAddingUserId(null);
    }
  };

  const handleManualSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) {
      addToast('User email is required', 'error');
      return;
    }

    setManualLoading(true);
    try {
      const res = await api.post(`/projects/${projectId}/members`, {
        email: email.trim(),
        role: manualRole
      });
      addToast(res.data.message || 'Member added to project!', 'success');
      onMemberAdded();
      setEmail('');
      setManualRole('member');
      fetchAvailableUsers();
    } catch (err) {
      addToast(err.message || 'Failed to add member', 'error');
    } finally {
      setManualLoading(false);
    }
  };

  const filteredUsers = availableUsers.filter(
    (u) =>
      u.name.toLowerCase().includes(userSearchQuery.toLowerCase()) ||
      u.email.toLowerCase().includes(userSearchQuery.toLowerCase())
  );

  return (
    <div className="modal-overlay">
      <div className="modal-container" style={{ maxWidth: '620px' }}>
        {/* Header */}
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
            <UserPlus size={20} color="var(--primary)" />
            <h2 className="modal-title">Manage Team & Add Members</h2>
          </div>
          <button
            onClick={onClose}
            style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Tab Switcher */}
        <div style={{ padding: '1rem 1.5rem 0', borderBottom: '1px solid var(--border-color)' }}>
          <div style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            background: 'var(--bg-primary)',
            padding: '0.25rem',
            borderRadius: 'var(--radius-sm)'
          }}>
            <button
              type="button"
              onClick={() => setActiveTab('existing')}
              style={{
                background: activeTab === 'existing' ? 'var(--bg-surface)' : 'transparent',
                color: activeTab === 'existing' ? 'var(--text-main)' : 'var(--text-muted)',
                border: 'none',
                padding: '0.5rem',
                borderRadius: 'var(--radius-sm)',
                fontWeight: '700',
                fontSize: '0.8125rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.375rem',
                transition: 'var(--transition)'
              }}
            >
              <Users size={15} />
              Existing Platform Users ({availableUsers.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('manual')}
              style={{
                background: activeTab === 'manual' ? 'var(--bg-surface)' : 'transparent',
                color: activeTab === 'manual' ? 'var(--text-main)' : 'var(--text-muted)',
                border: 'none',
                padding: '0.5rem',
                borderRadius: 'var(--radius-sm)',
                fontWeight: '700',
                fontSize: '0.8125rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.375rem',
                transition: 'var(--transition)'
              }}
            >
              <UserPlus size={15} />
              Add by Email
            </button>
          </div>
        </div>

        {/* Tab 1: Existing Users */}
        {activeTab === 'existing' && (
          <div className="modal-body" style={{ maxHeight: '380px', overflowY: 'auto' }}>
            {/* Search filter */}
            <div style={{ position: 'relative', marginBottom: '1rem' }}>
              <Search size={16} color="var(--text-dim)" style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)' }} />
              <input
                type="text"
                className="form-input"
                placeholder="Search registered platform users by name or email..."
                value={userSearchQuery}
                onChange={(e) => setUserSearchQuery(e.target.value)}
                style={{ paddingLeft: '2.25rem', fontSize: '0.875rem' }}
              />
            </div>

            {fetchingUsers ? (
              <div style={{ display: 'flex', justifyContent: 'center', padding: '2rem' }}>
                <div className="spinner" style={{ width: '24px', height: '24px' }} />
              </div>
            ) : filteredUsers.length === 0 ? (
              <p style={{ textAlign: 'center', color: 'var(--text-dim)', padding: '2rem', fontSize: '0.875rem' }}>
                No platform users found matching "{userSearchQuery}".
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
                {filteredUsers.map((u) => {
                  const isAdding = addingUserId === u.user_id;

                  return (
                    <div
                      key={u.user_id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '0.75rem 1rem',
                        background: 'rgba(15, 23, 42, 0.5)',
                        border: '1px solid var(--border-color)',
                        borderRadius: 'var(--radius-sm)',
                        gap: '0.75rem'
                      }}
                    >
                      {/* Left: Avatar & Details */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flex: 1, minWidth: 0 }}>
                        <div className="avatar" style={{ width: '32px', height: '32px', fontSize: '0.8125rem' }}>
                          {u.name.charAt(0).toUpperCase()}
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                          <span style={{ fontWeight: 700, fontSize: '0.875rem', color: 'var(--text-main)', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                            {u.name}
                          </span>
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                            {u.email}
                          </span>
                        </div>
                      </div>

                      {/* Right: Membership Status OR Role selector + Add button */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
                        {u.is_member ? (
                          <span
                            className={`badge ${u.role === 'maintainer' ? 'badge-priority-critical' : 'badge-open'}`}
                            style={{ textTransform: 'capitalize', display: 'flex', alignItems: 'center', gap: '0.25rem' }}
                          >
                            <Check size={12} />
                            {u.role}
                          </span>
                        ) : (
                          <>
                            <select
                              className="form-select"
                              value={selectedRoles[u.user_id] || 'member'}
                              onChange={(e) => setSelectedRoles({ ...selectedRoles, [u.user_id]: e.target.value })}
                              style={{ fontSize: '0.75rem', padding: '0.375rem 0.5rem' }}
                            >
                              <option value="member">Member</option>
                              <option value="maintainer">Maintainer</option>
                            </select>

                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => handleAddDirectUser(u)}
                              disabled={isAdding}
                            >
                              {isAdding ? <div className="spinner" /> : <><UserPlus size={14} /> Add</>}
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Manual Email Invite Form */}
        {activeTab === 'manual' && (
          <form onSubmit={handleManualSubmit}>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">User Email Address</label>
                <input
                  type="email"
                  className="form-input"
                  placeholder="colleague@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
                <span style={{ fontSize: '0.75rem', color: 'var(--primary)' }}>
                  If user doesn't have an account yet, a new BugTracker account will be created automatically!
                </span>
              </div>

              <div className="form-group">
                <label className="form-label">Project Role</label>
                <select
                  className="form-select"
                  value={manualRole}
                  onChange={(e) => setManualRole(e.target.value)}
                >
                  <option value="member">Member (Can create, view & edit reported issues)</option>
                  <option value="maintainer">Maintainer (Full project admin & issue assignment rights)</option>
                </select>
              </div>
            </div>

            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={manualLoading}>
                {manualLoading ? <div className="spinner" /> : 'Add Member'}
              </button>
            </div>
          </form>
        )}

        {activeTab === 'existing' && (
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Done
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
