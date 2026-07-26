import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { 
  Plus, UserPlus, Search, Filter, ArrowUpDown, 
  AlertCircle, Shield, CheckCircle2, Clock, Inbox, ChevronRight
} from 'lucide-react';
import api from '../services/api';
import { NewIssueModal } from '../components/NewIssueModal';
import { AddMemberModal } from '../components/AddMemberModal';
import { useToast } from '../components/Toast';

export const ProjectDetailPage = () => {
  const { id: projectId } = useParams();
  const [project, setProject] = useState(null);
  const [members, setMembers] = useState([]);
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters state
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [assigneeFilter, setAssigneeFilter] = useState('all');
  const [sortBy, setSortBy] = useState('created_desc');

  // Modals state
  const [isIssueModalOpen, setIsIssueModalOpen] = useState(false);
  const [isMemberModalOpen, setIsMemberModalOpen] = useState(false);

  const { addToast } = useToast();

  const fetchProjectDetails = useCallback(async () => {
    try {
      const [projRes, membersRes] = await Promise.all([
        api.get(`/projects/${projectId}`),
        api.get(`/projects/${projectId}/members`)
      ]);
      setProject(projRes.data.project);
      setMembers(membersRes.data.members);
    } catch (err) {
      addToast(err.message || 'Failed to load project details', 'error');
    }
  }, [projectId, addToast]);

  const fetchIssues = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (searchQuery) params.append('q', searchQuery);
      if (statusFilter !== 'all') params.append('status', statusFilter);
      if (priorityFilter !== 'all') params.append('priority', priorityFilter);
      if (assigneeFilter !== 'all') params.append('assignee', assigneeFilter);
      if (sortBy) params.append('sort', sortBy);

      const res = await api.get(`/projects/${projectId}/issues?${params.toString()}`);
      setIssues(res.data.issues);
    } catch (err) {
      addToast(err.message || 'Failed to load issues', 'error');
    } finally {
      setLoading(false);
    }
  }, [projectId, searchQuery, statusFilter, priorityFilter, assigneeFilter, sortBy, addToast]);

  useEffect(() => {
    fetchProjectDetails();
  }, [fetchProjectDetails]);

  useEffect(() => {
    fetchIssues();
  }, [fetchIssues]);

  const isMaintainer = project?.role === 'maintainer';

  return (
    <div className="main-content">
      {/* Breadcrumb Navigation */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem', fontSize: '0.875rem', color: 'var(--text-muted)' }}>
        <Link to="/projects" style={{ color: 'var(--text-muted)', textDecoration: 'none' }}>Projects</Link>
        <ChevronRight size={14} />
        <span style={{ color: 'var(--text-main)', fontWeight: 600 }}>{project?.name || 'Project Detail'}</span>
      </div>

      {/* Project Header Banner */}
      {project && (
        <div className="card" style={{ padding: '1.75rem', marginBottom: '2rem', background: 'linear-gradient(180deg, var(--bg-surface) 0%, rgba(30, 41, 59, 0.4) 100%)' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
                <span className="key-badge">{project.key}</span>
                <h1 style={{ fontSize: '1.75rem', fontWeight: 800 }}>{project.name}</h1>
                <span className={`badge ${isMaintainer ? 'badge-priority-critical' : 'badge-open'}`}>
                  {isMaintainer && <Shield size={12} />}
                  {project.role}
                </span>
              </div>
              <p style={{ color: 'var(--text-muted)', maxWidth: '640px', fontSize: '0.9375rem' }}>
                {project.description || 'No description available for this project.'}
              </p>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              {isMaintainer && (
                <button className="btn btn-secondary" onClick={() => setIsMemberModalOpen(true)}>
                  <UserPlus size={16} />
                  Manage Team
                </button>
              )}
              <button className="btn btn-primary" onClick={() => setIsIssueModalOpen(true)}>
                <Plus size={16} />
                New Issue
              </button>
            </div>
          </div>

          {/* Members Bar */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginTop: '1.25rem', paddingTop: '1rem', borderTop: '1px solid var(--border-color)', fontSize: '0.8125rem' }}>
            <span style={{ color: 'var(--text-dim)', fontWeight: 600 }}>TEAM MEMBERS ({members.length}):</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              {members.map((m) => (
                <div
                  key={m.user_id}
                  title={`${m.name} (${m.email}) - ${m.role}`}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.375rem',
                    background: 'var(--bg-primary)',
                    padding: '0.25rem 0.625rem',
                    borderRadius: 'var(--radius-full)',
                    border: '1px solid var(--border-color)'
                  }}
                >
                  <div className="avatar" style={{ width: '20px', height: '20px', fontSize: '0.6875rem' }}>
                    {m.name.charAt(0).toUpperCase()}
                  </div>
                  <span style={{ color: 'var(--text-main)', fontWeight: 500 }}>{m.name}</span>
                  {m.role === 'maintainer' && <Shield size={10} color="var(--primary)" />}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Toolbar: Search, Filters, Sorting */}
      <div className="card" style={{ padding: '1.25rem', marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center', justifyContent: 'space-between' }}>
          {/* Search Box */}
          <div style={{ position: 'relative', flex: '1 1 280px' }}>
            <Search size={18} color="var(--text-dim)" style={{ position: 'absolute', left: '0.875rem', top: '50%', transform: 'translateY(-50%)' }} />
            <input
              type="text"
              className="form-input"
              placeholder="Search issues by title or description..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ paddingLeft: '2.5rem', width: '100%' }}
            />
          </div>

          {/* Filters */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            {/* Status Filter */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
              <Filter size={14} color="var(--text-dim)" />
              <select
                className="form-select"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                style={{ fontSize: '0.8125rem', padding: '0.5rem 0.75rem' }}
              >
                <option value="all">All Statuses</option>
                <option value="open">Open</option>
                <option value="in_progress">In Progress</option>
                <option value="resolved">Resolved</option>
                <option value="closed">Closed</option>
              </select>
            </div>

            {/* Priority Filter */}
            <select
              className="form-select"
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              style={{ fontSize: '0.8125rem', padding: '0.5rem 0.75rem' }}
            >
              <option value="all">All Priorities</option>
              <option value="low">Low Priority</option>
              <option value="medium">Medium Priority</option>
              <option value="high">High Priority</option>
              <option value="critical">Critical</option>
            </select>

            {/* Assignee Filter */}
            <select
              className="form-select"
              value={assigneeFilter}
              onChange={(e) => setAssigneeFilter(e.target.value)}
              style={{ fontSize: '0.8125rem', padding: '0.5rem 0.75rem' }}
            >
              <option value="all">All Assignees</option>
              <option value="unassigned">Unassigned</option>
              {members.map((m) => (
                <option key={m.user_id} value={m.user_id}>
                  {m.name}
                </option>
              ))}
            </select>

            {/* Sort Dropdown */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
              <ArrowUpDown size={14} color="var(--text-dim)" />
              <select
                className="form-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                style={{ fontSize: '0.8125rem', padding: '0.5rem 0.75rem' }}
              >
                <option value="created_desc">Newest First</option>
                <option value="created_asc">Oldest First</option>
                <option value="priority_desc">Priority (High to Low)</option>
                <option value="status">Status</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Issues Table / List */}
      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}>
          <div className="spinner" style={{ width: '32px', height: '32px' }} />
        </div>
      ) : issues.length === 0 ? (
        <div className="card" style={{ padding: '3.5rem 2rem', textAlign: 'center' }}>
          <Inbox size={40} color="var(--text-dim)" style={{ marginBottom: '1rem' }} />
          <h3 style={{ fontSize: '1.125rem', fontWeight: 700, marginBottom: '0.375rem' }}>No issues found</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
            No issues match the selected search or filter criteria.
          </p>
        </div>
      ) : (
        <div className="card" style={{ overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.875rem' }}>
              <thead>
                <tr style={{ background: 'rgba(15, 23, 42, 0.4)', borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)', fontWeight: 600 }}>
                  <th style={{ padding: '1rem 1.25rem' }}>Issue</th>
                  <th style={{ padding: '1rem' }}>Status</th>
                  <th style={{ padding: '1rem' }}>Priority</th>
                  <th style={{ padding: '1rem' }}>Reporter</th>
                  <th style={{ padding: '1rem' }}>Assignee</th>
                  <th style={{ padding: '1rem 1.25rem', textAlign: 'right' }}>Created</th>
                </tr>
              </thead>
              <tbody>
                {issues.map((issue) => (
                  <tr
                    key={issue.id}
                    style={{
                      borderBottom: '1px solid var(--border-color)',
                      transition: 'var(--transition)',
                      cursor: 'pointer'
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--bg-surface-hover)')}
                    onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                  >
                    {/* Title & Key */}
                    <td style={{ padding: '1rem 1.25rem' }}>
                      <Link
                        to={`/issues/${issue.id}`}
                        style={{ textDecoration: 'none', color: 'inherit', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}
                      >
                        <span style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: '0.9375rem' }}>
                          {issue.title}
                        </span>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)', fontFamily: 'var(--font-mono)' }}>
                          #{project?.key}-{issue.id}
                        </span>
                      </Link>
                    </td>

                    {/* Status Badge */}
                    <td style={{ padding: '1rem' }}>
                      <span className={`badge badge-${issue.status}`}>
                        {issue.status.replace('_', ' ')}
                      </span>
                    </td>

                    {/* Priority Badge */}
                    <td style={{ padding: '1rem' }}>
                      <span className={`badge badge-priority-${issue.priority}`}>
                        {issue.priority}
                      </span>
                    </td>

                    {/* Reporter */}
                    <td style={{ padding: '1rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <div className="avatar" style={{ width: '24px', height: '24px', fontSize: '0.75rem' }}>
                          {issue.reporter.name.charAt(0).toUpperCase()}
                        </div>
                        <span style={{ color: 'var(--text-muted)' }}>{issue.reporter.name}</span>
                      </div>
                    </td>

                    {/* Assignee */}
                    <td style={{ padding: '1rem' }}>
                      {issue.assignee ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <div className="avatar" style={{ width: '24px', height: '24px', fontSize: '0.75rem', background: 'linear-gradient(135deg, #06b6d4, #3b82f6)' }}>
                            {issue.assignee.name.charAt(0).toUpperCase()}
                          </div>
                          <span style={{ color: 'var(--text-main)', fontWeight: 500 }}>{issue.assignee.name}</span>
                        </div>
                      ) : (
                        <span style={{ color: 'var(--text-dim)', italic: true }}>Unassigned</span>
                      )}
                    </td>

                    {/* Date */}
                    <td style={{ padding: '1rem 1.25rem', textAlign: 'right', color: 'var(--text-dim)', fontSize: '0.8125rem' }}>
                      {new Date(issue.created_at).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modals */}
      <NewIssueModal
        isOpen={isIssueModalOpen}
        onClose={() => setIsIssueModalOpen(false)}
        projectId={projectId}
        members={members}
        onIssueCreated={() => fetchIssues()}
      />

      <AddMemberModal
        isOpen={isMemberModalOpen}
        onClose={() => setIsMemberModalOpen(false)}
        projectId={projectId}
        onMemberAdded={() => fetchProjectDetails()}
      />
    </div>
  );
};
