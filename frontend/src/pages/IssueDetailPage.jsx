import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { 
  ChevronRight, MessageSquare, Send, Shield, User, Clock, 
  Trash2, AlertCircle, CheckCircle, ArrowLeft
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';

export const IssueDetailPage = () => {
  const { issueId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { addToast } = useToast();

  const [issue, setIssue] = useState(null);
  const [comments, setComments] = useState([]);
  const [members, setMembers] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(true);
  const [submittingComment, setSubmittingComment] = useState(false);
  const [updatingField, setUpdatingField] = useState(false);

  const fetchIssueDetail = useCallback(async () => {
    try {
      const res = await api.get(`/issues/${issueId}`);
      setIssue(res.data.issue);

      // Fetch comments
      const commentsRes = await api.get(`/issues/${issueId}/comments`);
      setComments(commentsRes.data.comments);

      // Fetch project members for assignee dropdown
      if (res.data.issue.project_id) {
        const membersRes = await api.get(`/projects/${res.data.issue.project_id}/members`);
        setMembers(membersRes.data.members);
      }
    } catch (err) {
      addToast(err.message || 'Failed to load issue', 'error');
    } finally {
      setLoading(false);
    }
  }, [issueId, addToast]);

  useEffect(() => {
    fetchIssueDetail();
  }, [fetchIssueDetail]);

  const handleUpdateIssue = async (updates) => {
    setUpdatingField(true);
    try {
      const res = await api.patch(`/issues/${issueId}`, updates);
      setIssue((prev) => ({ ...prev, ...res.data.issue }));
      addToast('Issue updated successfully', 'success');
    } catch (err) {
      addToast(err.message || 'Failed to update issue', 'error');
    } finally {
      setUpdatingField(false);
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    setSubmittingComment(true);
    try {
      const res = await api.post(`/issues/${issueId}/comments`, { body: newComment.trim() });
      setComments((prev) => [...prev, res.data.comment]);
      setNewComment('');
      addToast('Comment added', 'success');
    } catch (err) {
      addToast(err.message || 'Failed to post comment', 'error');
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleDeleteIssue = async () => {
    if (!window.confirm('Are you sure you want to permanently delete this issue?')) return;

    try {
      await api.delete(`/issues/${issueId}`);
      addToast('Issue deleted', 'info');
      navigate(`/projects/${issue.project_id}`);
    } catch (err) {
      addToast(err.message || 'Failed to delete issue', 'error');
    }
  };

  if (loading) {
    return (
      <div className="main-content" style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}>
        <div className="spinner" style={{ width: '32px', height: '32px' }} />
      </div>
    );
  }

  if (!issue) {
    return (
      <div className="main-content">
        <div className="card" style={{ padding: '3rem', textAlign: 'center' }}>
          <h2>Issue not found</h2>
          <Link to="/projects" className="btn btn-primary" style={{ marginTop: '1rem' }}>
            Back to Projects
          </Link>
        </div>
      </div>
    );
  }

  const isReporter = issue.reporter?.id === user?.id;
  const isMaintainer = issue.user_role === 'maintainer';
  const canEditControls = isReporter || isMaintainer;

  return (
    <div className="main-content">
      {/* Navigation Breadcrumb */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem', fontSize: '0.875rem', color: 'var(--text-muted)' }}>
        <Link to="/projects" style={{ color: 'var(--text-muted)', textDecoration: 'none' }}>Projects</Link>
        <ChevronRight size={14} />
        <Link to={`/projects/${issue.project_id}`} style={{ color: 'var(--text-muted)', textDecoration: 'none' }}>
          {issue.project_name}
        </Link>
        <ChevronRight size={14} />
        <span style={{ color: 'var(--text-main)', fontWeight: 600 }}>#{issue.project_key}-{issue.id}</span>
      </div>

      {/* Main Grid: Detail + Sidebar */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: '1.5rem' }}>
        
        {/* Left Main Section */}
        <div>
          {/* Issue Header */}
          <div className="card" style={{ padding: '1.75rem', marginBottom: '1.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem', marginBottom: '1rem' }}>
              <div>
                <span className="key-badge" style={{ marginBottom: '0.5rem', display: 'inline-block' }}>
                  #{issue.project_key}-{issue.id}
                </span>
                <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-main)', lineHeight: 1.3 }}>
                  {issue.title}
                </h1>
              </div>

              {canEditControls && (
                <button className="btn btn-danger btn-sm" onClick={handleDeleteIssue} title="Delete issue">
                  <Trash2 size={14} />
                </button>
              )}
            </div>

            {/* Description */}
            <div style={{ marginTop: '1.5rem', paddingTop: '1.25rem', borderTop: '1px solid var(--border-color)' }}>
              <h3 style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.75rem' }}>
                Description
              </h3>
              <div style={{
                color: 'var(--text-main)',
                fontSize: '0.9375rem',
                whiteSpace: 'pre-wrap',
                background: 'rgba(15, 23, 42, 0.5)',
                padding: '1.25rem',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border-color)'
              }}>
                {issue.description || <span style={{ color: 'var(--text-dim)', italic: true }}>No detailed description provided for this issue.</span>}
              </div>
            </div>
          </div>

          {/* Comments Section */}
          <div className="card" style={{ padding: '1.75rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem' }}>
              <MessageSquare size={20} color="var(--primary)" />
              <h2 style={{ fontSize: '1.125rem', fontWeight: 700 }}>
                Activity Thread ({comments.length})
              </h2>
            </div>

            {/* Comments List */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '2rem' }}>
              {comments.length === 0 ? (
                <p style={{ color: 'var(--text-dim)', fontSize: '0.875rem', textAlign: 'center', padding: '1.5rem' }}>
                  No comments yet. Start the conversation below!
                </p>
              ) : (
                comments.map((comment) => (
                  <div
                    key={comment.id}
                    style={{
                      background: 'rgba(15, 23, 42, 0.6)',
                      border: '1px solid var(--border-color)',
                      borderRadius: 'var(--radius-md)',
                      padding: '1.25rem'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
                        <div className="avatar" style={{ width: '28px', height: '28px', fontSize: '0.75rem' }}>
                          {comment.author.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <span style={{ fontWeight: 700, fontSize: '0.875rem', color: 'var(--text-main)' }}>
                            {comment.author.name}
                          </span>
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)', marginLeft: '0.5rem' }}>
                            ({comment.author.email})
                          </span>
                        </div>
                      </div>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                        <Clock size={12} />
                        {new Date(comment.created_at).toLocaleString()}
                      </span>
                    </div>

                    <p style={{ fontSize: '0.9375rem', color: 'var(--text-main)', whiteSpace: 'pre-wrap', lineHeight: 1.5 }}>
                      {comment.body}
                    </p>
                  </div>
                ))
              )}
            </div>

            {/* Comment Composer */}
            <form onSubmit={handleAddComment}>
              <div className="form-group" style={{ marginBottom: '0.75rem' }}>
                <label className="form-label">Add a Comment</label>
                <textarea
                  className="form-textarea"
                  placeholder="Share feedback, updates, or technical details..."
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  style={{ minHeight: '90px' }}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  type="submit"
                  className="btn btn-primary btn-sm"
                  disabled={submittingComment || !newComment.trim()}
                >
                  {submittingComment ? <div className="spinner" /> : <><Send size={14} /> Post Comment</>}
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Right Sidebar Metadata */}
        <div>
          <div className="card" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <h3 style={{ fontSize: '0.9375rem', fontWeight: 700, color: 'var(--text-main)', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
              Issue Metadata
            </h3>

            {/* Status Control */}
            <div>
              <label className="form-label">Status</label>
              {canEditControls ? (
                <select
                  className="form-select"
                  value={issue.status}
                  onChange={(e) => handleUpdateIssue({ status: e.target.value })}
                  disabled={updatingField}
                  style={{ width: '100%', marginTop: '0.25rem' }}
                >
                  <option value="open">Open</option>
                  <option value="in_progress">In Progress</option>
                  <option value="resolved">Resolved</option>
                  <option value="closed">Closed</option>
                </select>
              ) : (
                <div style={{ marginTop: '0.25rem' }}>
                  <span className={`badge badge-${issue.status}`}>
                    {issue.status.replace('_', ' ')}
                  </span>
                </div>
              )}
            </div>

            {/* Priority Control */}
            <div>
              <label className="form-label">Priority</label>
              {canEditControls ? (
                <select
                  className="form-select"
                  value={issue.priority}
                  onChange={(e) => handleUpdateIssue({ priority: e.target.value })}
                  disabled={updatingField}
                  style={{ width: '100%', marginTop: '0.25rem' }}
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </select>
              ) : (
                <div style={{ marginTop: '0.25rem' }}>
                  <span className={`badge badge-priority-${issue.priority}`}>
                    {issue.priority}
                  </span>
                </div>
              )}
            </div>

            {/* Assignee Control */}
            <div>
              <label className="form-label">Assignee</label>
              {canEditControls ? (
                <select
                  className="form-select"
                  value={issue.assignee ? issue.assignee.id : ''}
                  onChange={(e) => handleUpdateIssue({ assignee_id: e.target.value ? parseInt(e.target.value, 10) : null })}
                  disabled={updatingField}
                  style={{ width: '100%', marginTop: '0.25rem' }}
                >
                  <option value="">Unassigned</option>
                  {members.map((m) => (
                    <option key={m.user_id} value={m.user_id}>
                      {m.name} ({m.role})
                    </option>
                  ))}
                </select>
              ) : (
                <div style={{ marginTop: '0.25rem', fontSize: '0.875rem', color: 'var(--text-main)' }}>
                  {issue.assignee ? issue.assignee.name : 'Unassigned'}
                </div>
              )}
            </div>

            {/* Reporter Info */}
            <div style={{ paddingTop: '0.75rem', borderTop: '1px solid var(--border-color)' }}>
              <label className="form-label">Reporter</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.25rem' }}>
                <div className="avatar" style={{ width: '26px', height: '26px', fontSize: '0.75rem' }}>
                  {issue.reporter?.name?.charAt(0).toUpperCase()}
                </div>
                <span style={{ fontSize: '0.875rem', color: 'var(--text-main)', fontWeight: 500 }}>
                  {issue.reporter?.name}
                </span>
              </div>
            </div>

            {/* Timestamps */}
            <div style={{ paddingTop: '0.75rem', borderTop: '1px solid var(--border-color)', fontSize: '0.75rem', color: 'var(--text-dim)', display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
              <div>Created: {new Date(issue.created_at).toLocaleString()}</div>
              <div>Last Updated: {new Date(issue.updated_at).toLocaleString()}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
