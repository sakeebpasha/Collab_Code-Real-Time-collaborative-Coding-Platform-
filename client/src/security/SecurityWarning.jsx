/**
 * SecurityWarning.jsx
 * 
 * Premium glassmorphic warning / alert modal shown to the candidate
 * when a violation occurs or the session is locked.
 * Supports: violation warnings, fullscreen prompts, locked state.
 */
import React, { useEffect, useState } from 'react';
import { Shield, AlertTriangle, Lock, Maximize } from 'lucide-react';

const SEVERITY_COLOR = {
  INFO:     '#3b82f6',
  LOW:      '#f59e0b',
  MEDIUM:   '#f97316',
  HIGH:     '#ef4444',
  CRITICAL: '#dc2626',
};

/* ── Fullscreen Gate ──────────────────────────────────────────────────────── */
export function FullscreenGate({ onEnter }) {
  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 99999,
      background: 'rgba(10,10,14,0.97)',
      backdropFilter: 'blur(20px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center'
    }}>
      <div className="glass-panel animate-fade-in" style={{
        padding: '3rem', maxWidth: '440px', width: '90%',
        textAlign: 'center',
        border: '1px solid rgba(99,102,241,0.3)',
        boxShadow: '0 0 80px rgba(99,102,241,0.15)',
      }}>
        <div style={{
          width: 72, height: 72, borderRadius: '50%',
          background: 'rgba(99,102,241,0.15)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          margin: '0 auto 1.5rem auto',
          boxShadow: '0 0 30px rgba(99,102,241,0.3)',
          animation: 'pulse-glow 2s infinite'
        }}>
          <Shield size={36} color="#6366f1" />
        </div>
        <h2 style={{ fontSize: '1.75rem', marginBottom: '0.75rem', fontFamily: 'var(--font-display)' }}>
          🔐 Secure Interview Mode
        </h2>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem', lineHeight: 1.6 }}>
          This interview requires fullscreen mode.<br />
          Please enter fullscreen to continue.
        </p>
        <button
          className="btn-primary"
          onClick={onEnter}
          style={{ width: '100%', padding: '0.875rem', fontSize: '1rem', gap: '0.5rem' }}
        >
          <Maximize size={18} /> Enter Fullscreen
        </button>
      </div>
    </div>
  );
}

/* ── Security Warning Toast ───────────────────────────────────────────────── */
export function SecurityWarningToast({ event, onDismiss }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    setVisible(true);
    const t = setTimeout(() => { setVisible(false); setTimeout(onDismiss, 400); }, 5000);
    return () => clearTimeout(t);
  }, [onDismiss]);

  const color = SEVERITY_COLOR[event?.severity] || SEVERITY_COLOR.MEDIUM;

  return (
    <div style={{
      position: 'fixed', bottom: '2rem', right: '2rem', zIndex: 9998,
      maxWidth: '360px', width: '100%',
      transform: visible ? 'translateY(0)' : 'translateY(120%)',
      opacity: visible ? 1 : 0,
      transition: 'all 0.4s cubic-bezier(0.34,1.56,0.64,1)',
    }}>
      <div className="glass-panel" style={{
        padding: '1.25rem 1.5rem',
        border: `1px solid ${color}55`,
        boxShadow: `0 8px 32px ${color}33, 0 0 0 1px ${color}22`,
        borderRadius: 'var(--radius-md)',
        display: 'flex', gap: '1rem', alignItems: 'flex-start'
      }}>
        <div style={{
          width: 36, height: 36, borderRadius: '50%', flexShrink: 0,
          background: `${color}22`,
          display: 'flex', alignItems: 'center', justifyContent: 'center'
        }}>
          <AlertTriangle size={18} color={color} />
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: '0.25rem', color }}>
            ⚠️ Security Alert
          </div>
          <div style={{ fontSize: '0.825rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
            {getEventMessage(event?.eventType)}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── Session Locked Modal ─────────────────────────────────────────────────── */
export function SessionLockedModal({ violationScore, onAcknowledge }) {
  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 99998,
      background: 'rgba(10,10,14,0.95)',
      backdropFilter: 'blur(16px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center'
    }}>
      <div className="glass-panel animate-fade-in" style={{
        padding: '3rem', maxWidth: '440px', width: '90%',
        textAlign: 'center',
        border: '1px solid rgba(239,68,68,0.3)',
        boxShadow: '0 0 80px rgba(239,68,68,0.1)',
      }}>
        <div style={{
          width: 80, height: 80, borderRadius: '50%',
          background: 'rgba(239,68,68,0.1)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          margin: '0 auto 1.5rem auto',
          boxShadow: '0 0 40px rgba(239,68,68,0.2)',
        }}>
          <Lock size={36} color="#ef4444" />
        </div>
        <h2 style={{ fontSize: '1.75rem', marginBottom: '0.75rem', color: '#ef4444' }}>
          🔒 Session Locked
        </h2>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem', lineHeight: 1.6 }}>
          Your secure interview session has been temporarily locked due to security violations.
        </p>
        <div style={{
          background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)',
          borderRadius: 'var(--radius-md)', padding: '1rem', marginBottom: '2rem'
        }}>
          <div style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Violation Score</div>
          <div style={{ fontSize: '2rem', fontWeight: 800, color: '#ef4444' }}>{violationScore}</div>
        </div>
        <p style={{ color: 'var(--text-tertiary)', fontSize: '0.875rem' }}>
          Please contact your interviewer to unlock the session.
        </p>
        {onAcknowledge && (
          <button className="btn-secondary" onClick={onAcknowledge} style={{ marginTop: '1.5rem', width: '100%' }}>
            I Understand
          </button>
        )}
      </div>
    </div>
  );
}

/* ── Violation Warning Modal ──────────────────────────────────────────────── */
export function ViolationWarningModal({ count, threshold, onDismiss }) {
  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 9990,
      background: 'rgba(10,10,14,0.8)',
      backdropFilter: 'blur(8px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center'
    }}>
      <div className="glass-panel animate-fade-in" style={{
        padding: '2.5rem', maxWidth: '420px', width: '90%', textAlign: 'center',
        border: '1px solid rgba(249,115,22,0.3)',
        boxShadow: '0 0 60px rgba(249,115,22,0.1)',
      }}>
        <div style={{
          width: 64, height: 64, borderRadius: '50%',
          background: 'rgba(249,115,22,0.1)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          margin: '0 auto 1.5rem auto',
        }}>
          <AlertTriangle size={32} color="#f97316" />
        </div>
        <h2 style={{ fontSize: '1.5rem', marginBottom: '0.75rem' }}>⚠️ Security Warning</h2>
        <p style={{ color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: '1.5rem' }}>
          You have left the secure coding environment.
        </p>
        <div style={{
          padding: '0.75rem 1.25rem',
          background: 'rgba(249,115,22,0.08)',
          border: '1px solid rgba(249,115,22,0.2)',
          borderRadius: 'var(--radius-md)',
          marginBottom: '1.5rem',
          fontWeight: 600, fontSize: '1.125rem', color: '#f97316'
        }}>
          Violation: {count} / {threshold}
        </div>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginBottom: '2rem' }}>
          Please return to the interview. Further violations may lock your session.
        </p>
        <button className="btn-primary" onClick={onDismiss} style={{ width: '100%' }}>
          Return to Interview
        </button>
      </div>
    </div>
  );
}

/* ── Idle Warning Toast ──────────────────────────────────────────────────── */
export function IdleWarningToast() {
  return (
    <div style={{
      position: 'fixed', top: '1rem', left: '50%', transform: 'translateX(-50%)',
      zIndex: 9989, animation: 'slideDown 0.4s ease-out',
    }}>
      <div className="glass-panel" style={{
        padding: '0.75rem 1.5rem',
        border: '1px solid rgba(245,158,11,0.4)',
        boxShadow: '0 8px 32px rgba(245,158,11,0.2)',
        display: 'flex', alignItems: 'center', gap: '0.75rem',
        whiteSpace: 'nowrap'
      }}>
        <AlertTriangle size={16} color="#f59e0b" />
        <span style={{ fontSize: '0.875rem', color: '#f59e0b', fontWeight: 600 }}>
          ⏰ You appear idle. Move your cursor to continue.
        </span>
      </div>
    </div>
  );
}

/* ── Message helpers ─────────────────────────────────────────────────────── */
function getEventMessage(type) {
  const map = {
    TAB_SWITCH:          'You switched away from the interview tab.',
    WINDOW_BLUR:         'The interview window lost focus.',
    FULLSCREEN_EXIT:     'You exited fullscreen mode. Please return.',
    CODE_PASTE:          'A paste action was detected.',
    CODE_COPY:           'A copy action was detected.',
    CODE_CUT:            'A cut action was detected.',
    DEVTOOLS_SUSPECTED:  'Developer tools activity detected.',
    SHORTCUT_ATTEMPT:    'A restricted keyboard shortcut was detected.',
    CONTEXT_MENU_ATTEMPT:'Right-click is disabled in secure mode.',
    NAVIGATION_ATTEMPT:  'Navigation away was detected.',
    IDLE_DETECTED:       'You have been idle. Activity required.',
  };
  return map[type] || 'A security event was recorded.';
}
