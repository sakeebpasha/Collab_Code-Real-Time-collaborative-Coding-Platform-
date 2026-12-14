import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Terminal, Users, Code, Zap, Video, ArrowRight, LogOut } from 'lucide-react';
import AuthModal from '../components/Auth/AuthModal';

export default function Home() {
  const [roomId, setRoomId] = useState('');
  const [roomError, setRoomError] = useState('');
  const [username, setUsername] = useState('');
  const [mode, setMode] = useState('collab'); // 'collab' or 'interview'
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [loggedInUser, setLoggedInUser] = useState(null);
  
  const navigate = useNavigate();

  useEffect(() => {
    // Check if user is already logged in
    const storedUser = localStorage.getItem('username');
    if (storedUser) {
      setLoggedInUser(storedUser);
      setUsername(storedUser);
    }
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('username');
    localStorage.removeItem('email');
    setLoggedInUser(null);
    setUsername('');
  };

  const openAuth = (mode) => {
    setAuthMode(mode);
    setIsAuthModalOpen(true);
  };

  // Helper to generate a strictly 6-digit numeric room ID
  const generate6DigitRoomId = () => {
    const random6 = Math.floor(100000 + Math.random() * 900000).toString();
    setRoomId(random6);
    setRoomError('');
    return random6;
  };

  const handleRoomIdChange = (e) => {
    // Strictly allow only numbers, max 6 digits
    const cleaned = e.target.value.replace(/\D/g, '').slice(0, 6);
    setRoomId(cleaned);
    if (cleaned.length === 6 || cleaned.length === 0) {
      setRoomError('');
    }
  };

  const handleJoin = (e) => {
    e.preventDefault();
    if (!username.trim()) return;
    
    let targetRoomId = roomId.trim();

    // If empty, generate a random 6-digit number
    if (!targetRoomId) {
      targetRoomId = Math.floor(100000 + Math.random() * 900000).toString();
    } else if (targetRoomId.length !== 6 || !/^\d{6}$/.test(targetRoomId)) {
      setRoomError('Room ID must be exactly 6 digits (e.g. 583921).');
      return;
    }
    
    // Fallback if not logged in
    if (!loggedInUser) localStorage.setItem('username', username);
    
    if (mode === 'interview') {
      navigate(`/interview/${targetRoomId}`);
    } else {
      navigate(`/room/${targetRoomId}`);
    }
  };

  return (
    <div className="home-container">
      <style>{`
        .home-container {
          min-height: 100vh;
          display: flex;
          flex-direction: column;
          position: relative;
          overflow: hidden;
        }
        
        /* Background Elements */
        .bg-grid {
          position: absolute;
          inset: 0;
          background-image: 
            linear-gradient(to right, rgba(255,255,255,0.03) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(255,255,255,0.03) 1px, transparent 1px);
          background-size: 50px 50px;
          z-index: -2;
        }
        
        .bg-glow {
          position: absolute;
          width: 600px;
          height: 600px;
          background: radial-gradient(circle, rgba(99,102,241,0.15) 0%, transparent 70%);
          top: -200px;
          right: -200px;
          border-radius: 50%;
          z-index: -1;
        }
        
        .bg-glow-2 {
          position: absolute;
          width: 500px;
          height: 500px;
          background: radial-gradient(circle, rgba(236,72,153,0.1) 0%, transparent 70%);
          bottom: -100px;
          left: -100px;
          border-radius: 50%;
          z-index: -1;
        }

        /* Nav */
        nav {
          padding: 1.5rem 2rem;
          display: flex;
          justify-content: space-between;
          align-items: center;
          border-bottom: 1px solid var(--border-light);
          background: rgba(10, 10, 14, 0.8);
          backdrop-filter: blur(10px);
        }
        
        .logo {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          font-family: var(--font-display);
          font-size: 1.5rem;
          font-weight: 700;
        }

        /* Hero */
        .hero {
          flex: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 4rem 2rem;
          gap: 4rem;
          max-width: 1200px;
          margin: 0 auto;
        }

        .hero-content {
          flex: 1;
        }

        .hero-title {
          font-size: 4rem;
          line-height: 1.1;
          margin-bottom: 1.5rem;
          letter-spacing: -0.02em;
        }

        .hero-subtitle {
          font-size: 1.25rem;
          color: var(--text-secondary);
          margin-bottom: 2.5rem;
          line-height: 1.6;
          max-width: 500px;
        }

        .features-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 1.5rem;
          margin-top: 3rem;
        }

        .feature-item {
          display: flex;
          align-items: flex-start;
          gap: 1rem;
        }

        .feature-icon {
          background: rgba(99, 102, 241, 0.1);
          color: var(--accent-primary);
          padding: 0.75rem;
          border-radius: var(--radius-md);
        }

        .feature-text h4 {
          font-size: 1rem;
          margin-bottom: 0.25rem;
        }

        .feature-text p {
          font-size: 0.875rem;
          color: var(--text-secondary);
        }

        /* Join Form */
        .join-panel-container {
          flex: 0.8;
          perspective: 1000px;
        }
        
        .join-panel {
          padding: 2.5rem;
          transform: rotateY(-5deg) translateY(-10px);
          box-shadow: -20px 20px 40px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.1) inset;
          transition: transform 0.5s ease;
        }
        
        .join-panel:hover {
          transform: rotateY(0deg) translateY(0);
        }

        .tabs {
          display: flex;
          background: rgba(0,0,0,0.3);
          padding: 0.25rem;
          border-radius: var(--radius-md);
          margin-bottom: 2rem;
        }

        .tab {
          flex: 1;
          padding: 0.75rem;
          text-align: center;
          font-weight: 500;
          border-radius: var(--radius-sm);
          color: var(--text-secondary);
          transition: all var(--transition-fast);
        }

        .tab.active {
          background: var(--bg-elevated);
          color: var(--text-primary);
          box-shadow: 0 2px 10px rgba(0,0,0,0.2);
        }

        .form-group {
          margin-bottom: 1.5rem;
        }

        .form-group label {
          display: block;
          margin-bottom: 0.5rem;
          font-size: 0.875rem;
          font-weight: 500;
          color: var(--text-secondary);
        }

        .divider {
          display: flex;
          align-items: center;
          text-align: center;
          margin: 1.5rem 0;
          color: var(--text-tertiary);
          font-size: 0.875rem;
        }
        
        .divider::before, .divider::after {
          content: '';
          flex: 1;
          border-bottom: 1px solid var(--border-light);
        }
        
        .divider::before { margin-right: 1em; }
        .divider::after { margin-left: 1em; }
      `}</style>

      <div className="bg-grid"></div>
      <div className="bg-glow"></div>
      <div className="bg-glow-2"></div>

      <nav>
        <div className="logo">
          <Terminal size={28} color="var(--accent-primary)" />
          <span>CollabCode<span style={{ color: 'var(--accent-primary)' }}>.</span></span>
        </div>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          {loggedInUser ? (
            <>
              <span style={{ color: 'var(--text-secondary)' }}>Hi, <strong>{loggedInUser}</strong></span>
              <button className="btn-secondary" onClick={handleLogout} style={{ padding: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                <LogOut size={16} /> Logout
              </button>
            </>
          ) : (
            <>
              <button className="btn-secondary" onClick={() => openAuth('login')}>Log in</button>
              <button className="btn-primary" onClick={() => openAuth('register')}>Sign up free</button>
            </>
          )}
        </div>
      </nav>

      <main className="hero">
        <div className="hero-content animate-slide-up">
          <div className="glow-animation" style={{ display: 'inline-block', padding: '0.25rem 0.75rem', background: 'rgba(99, 102, 241, 0.1)', color: 'var(--accent-primary)', borderRadius: '999px', fontSize: '0.875rem', fontWeight: 600, marginBottom: '1rem', border: '1px solid rgba(99, 102, 241, 0.2)' }}>
            ✨ v1.0 is now live
          </div>
          <h1 className="hero-title" style={{ transition: 'transform 0.3s ease' }}>
            Code together, <br />
            <span className="gradient-text">evaluate instantly.</span>
          </h1>
          <p className="hero-subtitle">
            A real-time collaborative coding platform with zero-latency CRDT sync, in-browser execution, and AI-powered technical interviews.
          </p>

          <div className="features-grid">
            <div className="feature-item animate-slide-up" style={{ animationDelay: '0.1s' }}>
              <div className="feature-icon"><Users size={20} /></div>
              <div className="feature-text">
                <h4>Multiplayer Editing</h4>
                <p>Conflict-free live collaboration</p>
              </div>
            </div>
            <div className="feature-item animate-slide-up" style={{ animationDelay: '0.2s' }}>
              <div className="feature-icon"><Code size={20} /></div>
              <div className="feature-text">
                <h4>40+ Languages</h4>
                <p>Sandboxed in-browser execution</p>
              </div>
            </div>
            <div className="feature-item animate-slide-up" style={{ animationDelay: '0.3s' }}>
              <div className="feature-icon"><Zap size={20} /></div>
              <div className="feature-text">
                <h4>AI Interviewer</h4>
                <p>Gemini-powered code evaluation</p>
              </div>
            </div>
            <div className="feature-item animate-slide-up" style={{ animationDelay: '0.4s' }}>
              <div className="feature-icon"><Video size={20} /></div>
              <div className="feature-text">
                <h4>Built-in Presence</h4>
                <p>Live cursors and real-time chat</p>
              </div>
            </div>
          </div>
        </div>

        <div className="join-panel-container animate-slide-in-right" style={{ animationDelay: '0.5s' }}>
          <div className="glass-panel join-panel">
            <h2 style={{ marginBottom: '1.5rem' }}>Join a session</h2>
            
            <div className="tabs">
              <button 
                className={`tab ${mode === 'collab' ? 'active' : ''}`}
                onClick={() => setMode('collab')}
              >
                Collab Room
              </button>
              <button 
                className={`tab ${mode === 'interview' ? 'active' : ''}`}
                onClick={() => setMode('interview')}
              >
                Interview
              </button>
            </div>

            <form onSubmit={handleJoin}>
              <div className="form-group">
                <label>Your Name {loggedInUser ? '(Logged In)' : ''}</label>
                <input 
                  type="text" 
                  className="input-field" 
                  placeholder="e.g. Satoshi Nakamoto" 
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  disabled={!!loggedInUser}
                  required
                />
              </div>

              <div className="form-group">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                  <label style={{ margin: 0 }}>Room ID (6 Digits)</label>
                  <button 
                    type="button" 
                    onClick={generate6DigitRoomId}
                    style={{
                      background: 'rgba(139, 92, 246, 0.15)',
                      border: '1px solid rgba(139, 92, 246, 0.35)',
                      color: '#C4B5FD',
                      borderRadius: '6px',
                      padding: '2px 8px',
                      fontSize: '0.75rem',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                      fontWeight: 600
                    }}
                    title="Generate a random 6-digit room code"
                  >
                    🎲 Generate 6-Digit ID
                  </button>
                </div>
                <input 
                  type="text" 
                  inputMode="numeric"
                  maxLength={6}
                  pattern="[0-9]{6}"
                  className="input-field" 
                  placeholder="e.g. 583921 (Leave empty to auto-generate)" 
                  value={roomId}
                  onChange={handleRoomIdChange}
                  style={{
                    letterSpacing: roomId ? '2px' : 'normal',
                    fontWeight: roomId ? 700 : 'normal',
                    fontSize: roomId ? '1.05rem' : '0.9rem'
                  }}
                />
                {roomError ? (
                  <p style={{ color: '#F87171', fontSize: '0.78rem', marginTop: '0.4rem' }}>
                    ⚠️ {roomError}
                  </p>
                ) : (
                  <p style={{ color: 'var(--text-tertiary, #64748B)', fontSize: '0.75rem', marginTop: '0.35rem' }}>
                    Must be exactly 6 numbers (not more, not less).
                  </p>
                )}
              </div>

              <button type="submit" className="btn-primary" style={{ width: '100%', marginTop: '1rem' }}>
                {roomId.trim() ? `Join Room (${roomId})` : 'Create New 6-Digit Room'} 
                <ArrowRight size={18} />
              </button>
            </form>
          </div>
        </div>
      </main>

      <AuthModal 
        isOpen={isAuthModalOpen} 
        onClose={() => setIsAuthModalOpen(false)} 
        initialMode={authMode}
        onAuthSuccess={(user) => {
          setLoggedInUser(user.username);
          setUsername(user.username);
        }}
      />
    </div>
  );
}
