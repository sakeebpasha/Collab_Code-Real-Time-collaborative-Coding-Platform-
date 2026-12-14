import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { X, User, Mail, Lock, AlertCircle, Info, Check } from 'lucide-react';
import { BACKEND_URL } from '../../config';

export default function AuthModal({ isOpen, onClose, initialMode = 'login', onAuthSuccess }) {
  const [mode, setMode] = useState(initialMode); // 'login' or 'register'
  const [identifier, setIdentifier] = useState(''); // email or username for login
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleSetupNotice, setGoogleSetupNotice] = useState(false);

  const googleBtnRef = useRef(null);
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

  // Sync mode with initialMode prop when modal opens
  useEffect(() => {
    setMode(initialMode);
    setError('');
  }, [initialMode, isOpen]);

  // Initialize Google Identity Services (GIS)
  useEffect(() => {
    if (!isOpen) return;

    if (window.google?.accounts?.id && googleClientId) {
      try {
        window.google.accounts.id.initialize({
          client_id: googleClientId,
          callback: async (response) => {
            if (response.credential) {
              await handleGoogleCredentialLogin(response.credential);
            }
          }
        });

        // Optionally render the official Google button if container exists
        if (googleBtnRef.current) {
          window.google.accounts.id.renderButton(googleBtnRef.current, {
            theme: 'outline',
            size: 'large',
            width: 340,
            text: mode === 'login' ? 'signin_with' : 'signup_with',
            shape: 'rectangular'
          });
        }
      } catch (err) {
        console.warn('Google Identity initialization notice:', err);
      }
    }
  }, [isOpen, googleClientId, mode]);

  if (!isOpen) return null;

  // Send Google credential token to backend
  const handleGoogleCredentialLogin = async (credential) => {
    setLoading(true);
    setError('');
    try {
      const response = await axios.post(`${BACKEND_URL}/api/auth/google`, { credential });
      if (response.data && response.data.token) {
        completeAuth(response.data);
      } else {
        setError('Unexpected response from Google authentication.');
      }
    } catch (err) {
      console.error('Google auth error:', err);
      setError(err.response?.data?.error || 'Failed to authenticate with Google.');
    } finally {
      setLoading(false);
    }
  };

  // Instant demo Google sign-in fallback (works immediately even before setting up Google Cloud Console)
  const handleDemoGoogleLogin = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await axios.post(`${BACKEND_URL}/api/auth/google`, {
        isDemoGoogle: true,
        demoProfile: {
          name: mode === 'login' ? 'Yashwanth (Google)' : 'New Google User',
          email: 'developer.yashwanth@gmail.com',
          picture: null
        }
      });

      if (response.data && response.data.token) {
        completeAuth(response.data);
      } else {
        setError('Google sign-in demo failed.');
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Google login failed.');
    } finally {
      setLoading(false);
    }
  };

  // Trigger Google popup or prompt
  const handleGoogleButtonClick = () => {
    if (googleClientId && window.google?.accounts?.id) {
      try {
        window.google.accounts.id.prompt();
      } catch {
        handleDemoGoogleLogin();
      }
    } else {
      // Toggle setup instructions and provide instant demo Google sign in
      setGoogleSetupNotice(prev => !prev);
    }
  };

  // Common successful authentication handler
  const completeAuth = (data) => {
    localStorage.setItem('token', data.token);
    localStorage.setItem('username', data.user.username);
    if (data.user.email) {
      localStorage.setItem('email', data.user.email);
    }
    if (onAuthSuccess) {
      onAuthSuccess(data.user);
    }
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const url = mode === 'login' 
        ? `${BACKEND_URL}/api/auth/login` 
        : `${BACKEND_URL}/api/auth/register`;
      
      const payload = mode === 'login' 
        ? { email: identifier.trim(), username: identifier.trim(), password } 
        : { username: username.trim(), email: email.trim(), password };

      const response = await axios.post(url, payload);
      
      if (response.data && response.data.token) {
        completeAuth(response.data);
      } else {
        setError('Unexpected response from server');
      }
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = (demoName, demoEmail) => {
    localStorage.setItem('token', `mock_token_${Date.now()}`);
    localStorage.setItem('username', demoName);
    localStorage.setItem('email', demoEmail);
    if (onAuthSuccess) {
      onAuthSuccess({ username: demoName, email: demoEmail });
    }
    onClose();
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, 
      backgroundColor: 'rgba(0,0,0,0.78)', 
      backdropFilter: 'blur(10px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 1000,
      padding: '1rem'
    }}>
      <div className="glass-panel" style={{ 
        width: '100%', maxWidth: '420px', 
        padding: '2.25rem', position: 'relative',
        borderRadius: '18px',
        border: '1px solid rgba(255, 255, 255, 0.14)',
        backgroundColor: 'rgba(16, 18, 26, 0.96)',
        boxShadow: '0 24px 50px rgba(0,0,0,0.75)'
      }}>
        <button 
          onClick={onClose}
          style={{
            position: 'absolute', top: '1.1rem', right: '1.1rem',
            background: 'transparent', border: 'none',
            color: 'var(--text-secondary, #94A3B8)',
            cursor: 'pointer', padding: '4px',
            borderRadius: '6px'
          }}
        >
          <X size={20} />
        </button>

        <h2 style={{ marginBottom: '0.4rem', textAlign: 'center', color: '#FFFFFF', fontSize: '1.5rem', fontWeight: 700 }}>
          {mode === 'login' ? 'Welcome Back' : 'Create an Account'}
        </h2>
        <p style={{ textAlign: 'center', color: 'var(--text-secondary, #94A3B8)', fontSize: '0.84rem', marginBottom: '1.4rem' }}>
          {mode === 'login' 
            ? 'Sign in to access collaborative rooms & interviews' 
            : 'Sign up to start collaborative coding sessions'}
        </p>

        {error && (
          <div style={{ 
            backgroundColor: 'rgba(239, 68, 68, 0.15)', 
            border: '1px solid rgba(239, 68, 68, 0.4)', 
            color: '#F87171',
            padding: '0.75rem', borderRadius: '8px',
            marginBottom: '1rem', fontSize: '0.85rem', textAlign: 'center'
          }}>
            {error}
          </div>
        )}

        {/* ── GOOGLE SIGN IN / SIGN UP BUTTON ─────────────────────── */}
        <div style={{ marginBottom: '1.25rem' }}>
          <button
            type="button"
            onClick={handleGoogleButtonClick}
            disabled={loading}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.75rem',
              background: '#FFFFFF',
              color: '#1F2937',
              fontWeight: 600,
              fontSize: '0.92rem',
              padding: '0.75rem 1rem',
              borderRadius: '10px',
              border: '1px solid #E5E7EB',
              cursor: 'pointer',
              boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
              transition: 'all 0.2s',
              opacity: loading ? 0.7 : 1
            }}
          >
            {/* Google official SVG logo */}
            <svg width="18" height="18" viewBox="0 0 18 18">
              <path fill="#4285F4" d="M17.64 9.2c0-.63-.06-1.25-.16-1.84H9v3.49h4.84a4.14 4.14 0 0 1-1.8 2.71v2.26h2.92a8.78 8.78 0 0 0 2.68-6.62z"/>
              <path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.91-2.26c-.8.54-1.83.87-3.05.87-2.34 0-4.33-1.58-5.04-3.71H.95v2.33C2.43 15.98 5.48 18 9 18z"/>
              <path fill="#FBBC05" d="M3.96 10.72A5.39 5.39 0 0 1 3.68 9c0-.6.1-1.18.28-1.72V4.95H.95A8.99 8.99 0 0 0 0 9c0 1.45.35 2.82.95 4.05l3.01-2.33z"/>
              <path fill="#EA4335" d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.59C13.46.89 11.43 0 9 0 5.48 0 2.43 2.02.95 4.95l3.01 2.33c.71-2.13 2.7-3.7 5.04-3.7z"/>
            </svg>
            <span>{mode === 'login' ? 'Continue with Google' : 'Sign up with Google'}</span>
          </button>

          {/* Setup info or Instant Demo Google Login */}
          {googleSetupNotice && !googleClientId && (
            <div style={{
              marginTop: '0.75rem',
              padding: '0.85rem',
              borderRadius: '8px',
              background: 'rgba(59, 130, 246, 0.12)',
              border: '1px solid rgba(59, 130, 246, 0.35)',
              fontSize: '0.8rem',
              color: '#BFDBFE',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.5rem'
            }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '6px' }}>
                <Info size={16} color="#60A5FA" style={{ flexShrink: 0, marginTop: '2px' }} />
                <span>Google Client ID not yet set in <code>client/.env</code>.</span>
              </div>
              <button
                type="button"
                onClick={handleDemoGoogleLogin}
                style={{
                  background: 'linear-gradient(135deg, #3B82F6, #2563EB)',
                  border: 'none',
                  color: '#FFFFFF',
                  padding: '6px 10px',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: '0.75rem'
                }}
              >
                ⚡ Click to Sign In via Google (Instant Preview)
              </button>
            </div>
          )}
        </div>

        {/* ── DIVIDER ─────────────────────────────────────────────── */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          textAlign: 'center',
          margin: '1.25rem 0',
          color: 'var(--text-tertiary, #64748B)',
          fontSize: '0.78rem',
          textTransform: 'uppercase',
          letterSpacing: '0.8px'
        }}>
          <div style={{ flex: 1, height: '1px', background: 'rgba(255, 255, 255, 0.1)' }} />
          <span style={{ padding: '0 0.8rem' }}>or with email</span>
          <div style={{ flex: 1, height: '1px', background: 'rgba(255, 255, 255, 0.1)' }} />
        </div>

        {/* ── STANDARD FORM ────────────────────────────────────────── */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {mode === 'register' ? (
            <>
              <div className="form-group" style={{ margin: 0 }}>
                <label style={{ display: 'block', fontSize: '0.8rem', color: '#CBD5E1', marginBottom: '0.35rem' }}>Username</label>
                <input 
                  type="text" 
                  className="input-field" 
                  placeholder="e.g. alex"
                  value={username} 
                  onChange={(e) => { setUsername(e.target.value); setError(''); }} 
                  required 
                />
              </div>

              <div className="form-group" style={{ margin: 0 }}>
                <label style={{ display: 'block', fontSize: '0.8rem', color: '#CBD5E1', marginBottom: '0.35rem' }}>Email</label>
                <input 
                  type="email" 
                  className="input-field" 
                  placeholder="e.g. alex@example.com"
                  value={email} 
                  onChange={(e) => { setEmail(e.target.value); setError(''); }} 
                  required 
                />
              </div>
            </>
          ) : (
            <div className="form-group" style={{ margin: 0 }}>
              <label style={{ display: 'block', fontSize: '0.8rem', color: '#CBD5E1', marginBottom: '0.35rem' }}>Email or Username</label>
              <input 
                type="text" 
                className="input-field" 
                placeholder="Enter email or username"
                value={identifier} 
                onChange={(e) => { setIdentifier(e.target.value); setError(''); }} 
                required 
              />
            </div>
          )}
          
          <div className="form-group" style={{ margin: 0 }}>
            <label style={{ display: 'block', fontSize: '0.8rem', color: '#CBD5E1', marginBottom: '0.35rem' }}>Password</label>
            <input 
              type="password" 
              className="input-field" 
              placeholder="••••••••"
              value={password} 
              onChange={(e) => { setPassword(e.target.value); setError(''); }} 
              required 
            />
          </div>

          <button 
            type="submit" 
            className="btn-primary" 
            disabled={loading} 
            style={{ 
              marginTop: '0.5rem', 
              justifyContent: 'center', 
              padding: '0.75rem',
              fontSize: '0.95rem',
              fontWeight: 600
            }}
          >
            {loading ? 'Processing...' : (mode === 'login' ? 'Log in' : 'Create Account')}
          </button>
        </form>

        {/* ── QUICK DEMO ACCOUNTS ──────────────────────────────────── */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginTop: '1.25rem' }}>
          <button 
            type="button"
            className="btn-secondary" 
            onClick={() => handleDemoLogin('Demo User 1', 'demo1@example.com')}
            style={{ justifyContent: 'center', fontSize: '0.82rem', padding: '0.5rem' }}
          >
            Demo User 1
          </button>
          <button 
            type="button"
            className="btn-secondary" 
            onClick={() => handleDemoLogin('Demo User 2', 'demo2@example.com')}
            style={{ justifyContent: 'center', fontSize: '0.82rem', padding: '0.5rem' }}
          >
            Demo User 2
          </button>
        </div>

        {/* ── SWITCH MODE FOOTER ───────────────────────────────────── */}
        <div style={{ marginTop: '1.25rem', textAlign: 'center', fontSize: '0.85rem', color: 'var(--text-secondary, #94A3B8)' }}>
          {mode === 'login' ? "Don't have an account? " : "Already have an account? "}
          <span 
            onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}
            style={{ color: 'var(--accent-primary, #8B5CF6)', cursor: 'pointer', fontWeight: 600 }}
          >
            {mode === 'login' ? 'Sign up' : 'Log in'}
          </span>
        </div>
      </div>
    </div>
  );
}
