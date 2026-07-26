import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bug, ArrowRight, ShieldCheck, Zap, Sun, Moon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../components/Toast';

export const AuthPage = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const { login, signup } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isLogin) {
        await login(email, password);
        addToast('Welcome back!', 'success');
      } else {
        await signup(name, email, password);
        addToast('Account created successfully!', 'success');
      }
      navigate('/projects');
    } catch (err) {
      addToast(err.message || 'Authentication failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  const fillDemoAccount = async (demoEmail, demoPassword) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setLoading(true);
    try {
      await login(demoEmail, demoPassword);
      addToast('Logged in as demo user!', 'success');
      navigate('/projects');
    } catch (err) {
      addToast(err.message || 'Demo login failed. Ensure seed database is loaded.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '2rem 1.5rem',
      position: 'relative',
      background: 'radial-gradient(circle at 50% 0%, rgba(59, 130, 246, 0.12), transparent 70%), var(--bg-primary)'
    }}>
      {/* Top Right Theme Toggle */}
      <button
        onClick={toggleTheme}
        className="btn btn-secondary btn-sm"
        title={`Switch to ${theme === 'light' ? 'Dark' : 'Light'} Mode`}
        style={{
          position: 'absolute',
          top: '1.5rem',
          right: '1.5rem',
          padding: '0.45rem 0.65rem'
        }}
      >
        {theme === 'light' ? <Moon size={16} color="var(--text-main)" /> : <Sun size={16} color="#fde047" />}
      </button>

      <div style={{ width: '100%', maxWidth: '440px' }}>
        {/* Brand Header */}
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{
            width: '52px',
            height: '52px',
            borderRadius: 'var(--radius-lg)',
            background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 0 25px rgba(59, 130, 246, 0.5)',
            marginBottom: '1rem'
          }}>
            <Bug size={30} color="#fff" />
          </div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: '800', letterSpacing: '-0.02em' }}>
            Bug<span style={{ color: 'var(--primary)' }}>Tracker</span>
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9375rem', marginTop: '0.375rem' }}>
            Streamlined issue tracking for modern engineering teams
          </p>
        </div>

        {/* Card */}
        <div className="card" style={{ padding: '2rem' }}>
          {/* Auth Tabs */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            background: 'var(--bg-primary)',
            padding: '0.25rem',
            borderRadius: 'var(--radius-sm)',
            marginBottom: '1.5rem'
          }}>
            <button
              type="button"
              onClick={() => setIsLogin(true)}
              style={{
                background: isLogin ? 'var(--bg-surface)' : 'transparent',
                color: isLogin ? 'var(--text-main)' : 'var(--text-muted)',
                border: 'none',
                padding: '0.625rem',
                borderRadius: 'var(--radius-sm)',
                fontWeight: '700',
                fontSize: '0.875rem',
                cursor: 'pointer',
                transition: 'var(--transition)'
              }}
            >
              Log In
            </button>
            <button
              type="button"
              onClick={() => setIsLogin(false)}
              style={{
                background: !isLogin ? 'var(--bg-surface)' : 'transparent',
                color: !isLogin ? 'var(--text-main)' : 'var(--text-muted)',
                border: 'none',
                padding: '0.625rem',
                borderRadius: 'var(--radius-sm)',
                fontWeight: '700',
                fontSize: '0.875rem',
                cursor: 'pointer',
                transition: 'var(--transition)'
              }}
            >
              Sign Up
            </button>
          </div>

          <form onSubmit={handleSubmit}>
            {!isLogin && (
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Alex Morgan"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required={!isLogin}
                />
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Email Address</label>
              <input
                type="email"
                className="form-input"
                placeholder="alex@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Password</label>
              <input
                type="password"
                className="form-input"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%', marginTop: '0.5rem', padding: '0.75rem' }}
              disabled={loading}
            >
              {loading ? (
                <div className="spinner" />
              ) : (
                <>
                  {isLogin ? 'Sign In' : 'Create Account'}
                  <ArrowRight size={18} />
                </>
              )}
            </button>
          </form>

          {/* Quick Demo Credentials */}
          <div style={{
            marginTop: '1.75rem',
            paddingTop: '1.25rem',
            borderTop: '1px solid var(--border-color)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', marginBottom: '0.75rem' }}>
              <Zap size={14} color="var(--accent-cyan)" />
              <span style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Quick Demo Login
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.625rem' }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => fillDemoAccount('alex@example.com', 'password123')}
                style={{ fontSize: '0.75rem', justifyContent: 'flex-start' }}
              >
                <ShieldCheck size={14} color="#3b82f6" />
                Maintainer Demo
              </button>

              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => fillDemoAccount('sarah@example.com', 'password123')}
                style={{ fontSize: '0.75rem', justifyContent: 'flex-start' }}
              >
                <Zap size={14} color="#8b5cf6" />
                Developer Demo
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
