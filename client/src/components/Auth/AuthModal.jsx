import React, { useState } from 'react';
import axios from 'axios';
import { X } from 'lucide-react';

export default function AuthModal({ isOpen, onClose, initialMode = 'login', onAuthSuccess }) {
  const [mode, setMode] = useState(initialMode); // 'login' or 'register'
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const url = mode === 'login' 
        ? 'http://localhost:5000/api/auth/login' 
        : 'http://localhost:5000/api/auth/register';
      
      const payload = mode === 'login' 
        ? { email, password } 
        : { username, email, password };

      const response = await axios.post(url, payload);
      
      // Store token and user
      localStorage.setItem('token', response.data.token);
      localStorage.setItem('username', response.data.user.username);
      
      onAuthSuccess(response.data.user);
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, 
      backgroundColor: 'rgba(0,0,0,0.7)', 
      backdropFilter: 'blur(8px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 1000
    }}>
      <div className="glass-panel" style={{ 
        width: '100%', maxWidth: '400px', 
        padding: '2rem', position: 'relative',
        animation: 'fadeIn 0.3s ease-out'
      }}>
        <button 
          onClick={onClose}
          style={{ position: 'absolute', top: '1rem', right: '1rem', color: 'var(--text-secondary)' }}
        >
          <X size={20} />
        </button>

        <h2 style={{ marginBottom: '1.5rem', textAlign: 'center' }}>
          {mode === 'login' ? 'Welcome Back' : 'Create an Account'}
        </h2>

        {error && (
          <div style={{ 
            backgroundColor: 'rgba(239, 68, 68, 0.1)', 
            border: '1px solid var(--error)', 
            color: 'var(--error)',
            padding: '0.75rem', borderRadius: 'var(--radius-sm)',
            marginBottom: '1rem', fontSize: '0.875rem', textAlign: 'center'
          }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {mode === 'register' && (
            <div className="form-group" style={{ margin: 0 }}>
              <label>Username</label>
              <input 
                type="text" 
                className="input-field" 
                value={username} onChange={(e) => setUsername(e.target.value)} required 
              />
            </div>
          )}
          
          <div className="form-group" style={{ margin: 0 }}>
            <label>Email</label>
            <input 
              type="email" 
              className="input-field" 
              value={email} onChange={(e) => setEmail(e.target.value)} required 
            />
          </div>

          <div className="form-group" style={{ margin: 0 }}>
            <label>Password</label>
            <input 
              type="password" 
              className="input-field" 
              value={password} onChange={(e) => setPassword(e.target.value)} required 
            />
          </div>

          <button type="submit" className="btn-primary" disabled={loading} style={{ marginTop: '0.5rem', justifyContent: 'center' }}>
            {loading ? 'Processing...' : (mode === 'login' ? 'Log in' : 'Sign up')}
          </button>
        </form>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginTop: '1.5rem' }}>
          <button 
            className="btn-secondary" 
            onClick={(e) => {
              e.preventDefault();
              localStorage.setItem('token', 'demo-token-1');
              localStorage.setItem('username', 'Demo User 1');
              onAuthSuccess({ username: 'Demo User 1', email: 'demo1@example.com' });
              onClose();
            }}
            style={{ justifyContent: 'center', fontSize: '0.875rem' }}
          >
            Demo User 1
          </button>
          <button 
            className="btn-secondary" 
            onClick={(e) => {
              e.preventDefault();
              localStorage.setItem('token', 'demo-token-2');
              localStorage.setItem('username', 'Demo User 2');
              onAuthSuccess({ username: 'Demo User 2', email: 'demo2@example.com' });
              onClose();
            }}
            style={{ justifyContent: 'center', fontSize: '0.875rem' }}
          >
            Demo User 2
          </button>
        </div>

        <div style={{ marginTop: '1.5rem', textAlign: 'center', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
          {mode === 'login' ? "Don't have an account? " : "Already have an account? "}
          <span 
            onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
            style={{ color: 'var(--accent-primary)', cursor: 'pointer', fontWeight: 600 }}
          >
            {mode === 'login' ? 'Sign up' : 'Log in'}
          </span>
        </div>
      </div>
    </div>
  );
}
