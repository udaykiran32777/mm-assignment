import React, { useState } from 'react';
import { X, FolderPlus } from 'lucide-react';
import api from '../services/api';
import { useToast } from './Toast';

export const NewProjectModal = ({ isOpen, onClose, onProjectCreated }) => {
  const [name, setName] = useState('');
  const [key, setKey] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const { addToast } = useToast();

  if (!isOpen) return null;

  const handleNameChange = (e) => {
    const val = e.target.value;
    setName(val);
    if (!key || key.length <= 4) {
      // Auto-generate key from first letters of words or first 3 chars
      const words = val.trim().split(/\s+/).filter(Boolean);
      let autoKey = '';
      if (words.length >= 2) {
        autoKey = (words[0][0] + words[1][0]).toUpperCase();
      } else if (val.length >= 2) {
        autoKey = val.slice(0, 3).toUpperCase();
      }
      setKey(autoKey);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim() || !key.trim()) {
      addToast('Project name and key are required', 'error');
      return;
    }

    setLoading(true);
    try {
      const res = await api.post('/projects', {
        name: name.trim(),
        key: key.trim().toUpperCase(),
        description: description.trim()
      });
      addToast('Project created successfully!', 'success');
      onProjectCreated(res.data.project);
      onClose();
      setName('');
      setKey('');
      setDescription('');
    } catch (err) {
      addToast(err.message || 'Failed to create project', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-container">
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
            <FolderPlus size={20} color="var(--primary)" />
            <h2 className="modal-title">Create New Project</h2>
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
              <label className="form-label">Project Name</label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g. Platform API Service"
                value={name}
                onChange={handleNameChange}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Project Key (Short Identifier)</label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g. API"
                maxLength={8}
                value={key}
                onChange={(e) => setKey(e.target.value.toUpperCase())}
                required
                style={{ fontFamily: 'var(--font-mono)' }}
              />
              <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>
                Used as a prefix for issues (e.g. API-101)
              </span>
            </div>

            <div className="form-group">
              <label className="form-label">Description (Optional)</label>
              <textarea
                className="form-textarea"
                placeholder="Brief summary of project goals..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? <div className="spinner" /> : 'Create Project'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
