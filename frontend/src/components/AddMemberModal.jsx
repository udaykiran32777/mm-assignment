import React, { useState } from 'react';
import { X, UserPlus } from 'lucide-react';
import api from '../services/api';
import { useToast } from './Toast';

export const AddMemberModal = ({ isOpen, onClose, projectId, onMemberAdded }) => {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('member');
  const [loading, setLoading] = useState(false);
  const { addToast } = useToast();

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) {
      addToast('User email is required', 'error');
      return;
    }

    setLoading(true);
    try {
      const res = await api.post(`/projects/${projectId}/members`, {
        email: email.trim(),
        role
      });
      addToast(res.data.message || 'Member added to project!', 'success');
      onMemberAdded();
      onClose();
      setEmail('');
      setRole('member');
    } catch (err) {
      addToast(err.message || 'Failed to add member', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-container">
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
            <UserPlus size={20} color="var(--primary)" />
            <h2 className="modal-title">Invite / Add Team Member</h2>
          </div>
          <button
            onClick={onClose}
            style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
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
              <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>
                User must already have an account in BugTracker
              </span>
            </div>

            <div className="form-group">
              <label className="form-label">Project Role</label>
              <select
                className="form-select"
                value={role}
                onChange={(e) => setRole(e.target.value)}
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
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? <div className="spinner" /> : 'Add Member'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
