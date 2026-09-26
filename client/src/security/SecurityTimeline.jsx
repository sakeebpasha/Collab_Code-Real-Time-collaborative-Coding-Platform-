/**
 * SecurityTimeline.jsx
 * 
 * Real-time scrollable event timeline for the interviewer dashboard.
 * Shows timestamped security events with color-coded severity.
 */
import React from 'react';
import { Shield, AlertTriangle, Info, AlertCircle, Zap } from 'lucide-react';

const SEVERITY_CONFIG = {
  INFO:     { color: '#3b82f6', icon: Info,          bg: 'rgba(59,130,246,0.08)' },
  LOW:      { color: '#f59e0b', icon: AlertTriangle,  bg: 'rgba(245,158,11,0.08)' },
  MEDIUM:   { color: '#f97316', icon: AlertTriangle,  bg: 'rgba(249,115,22,0.08)' },
  HIGH:     { color: '#ef4444', icon: AlertCircle,    bg: 'rgba(239,68,68,0.08)'  },
  CRITICAL: { color: '#dc2626', icon: Zap,            bg: 'rgba(220,38,38,0.08)'  },
};

const EVENT_LABELS = {
  TAB_SWITCH:           'Tab switched',
  WINDOW_BLUR:          'Window lost focus',
  WINDOW_FOCUS_RETURN:  'Focus restored',
  FULLSCREEN_EXIT:      'Exited fullscreen',
  FULLSCREEN_ENTER:     'Fullscreen restored',
  CODE_COPY:            'Copy detected',
  CODE_PASTE:           'Paste detected',
  CODE_CUT:             'Cut detected',
  SHORTCUT_ATTEMPT:     'Shortcut attempt',
  DEVTOOLS_SUSPECTED:   'DevTools suspected',
  CONTEXT_MENU_ATTEMPT: 'Right-click attempt',
  PAGE_RELOAD:          'Page reload',
  NAVIGATION_ATTEMPT:   'Navigation attempt',
  SESSION_RECONNECT:    'Session reconnected',
  NETWORK_DISCONNECT:   'Network disconnect',
  IDLE_WARNING:         'Idle warning',
  IDLE_DETECTED:        'Idle detected',
  SESSION_LOCKED:       'Session locked',
  SESSION_UNLOCKED:     'Session unlocked',
  EXECUTION_BLOCKED:    'Execution blocked',
  DUPLICATE_SESSION:    'Duplicate session',
};

function formatTime(ts) {
  const d = new Date(ts);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

export default function SecurityTimeline({ events = [], maxHeight = '350px' }) {
  if (events.length === 0) {
    return (
      <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-tertiary)' }}>
        <Shield size={32} style={{ opacity: 0.3, marginBottom: '0.75rem' }} />
        <p style={{ fontSize: '0.875rem' }}>No security events yet.</p>
      </div>
    );
  }

  return (
    <div style={{ maxHeight, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
      {events.map((evt, i) => {
        const cfg = SEVERITY_CONFIG[evt.severity] || SEVERITY_CONFIG.INFO;
        const Icon = cfg.icon;
        return (
          <div
            key={i}
            style={{
              display: 'flex', gap: '0.75rem', alignItems: 'flex-start',
              padding: '0.6rem 0.875rem',
              background: cfg.bg,
              border: `1px solid ${cfg.color}22`,
              borderRadius: 'var(--radius-sm)',
              borderLeft: `3px solid ${cfg.color}`,
              animation: i === 0 ? 'slideInRight 0.3s ease-out' : 'none',
            }}
          >
            <Icon size={14} color={cfg.color} style={{ marginTop: 2, flexShrink: 0 }} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                  {EVENT_LABELS[evt.eventType] || evt.eventType}
                </span>
                <span style={{ fontSize: '0.7rem', color: 'var(--text-tertiary)', flexShrink: 0, fontFamily: 'var(--font-mono)' }}>
                  {formatTime(evt.timestamp)}
                </span>
              </div>
              {evt.metadata && Object.keys(evt.metadata).length > 0 && (
                <div style={{ fontSize: '0.7rem', color: 'var(--text-tertiary)', marginTop: '0.15rem' }}>
                  {Object.entries(evt.metadata).map(([k,v]) => `${k}: ${v}`).join(' · ')}
                </div>
              )}
            </div>
            <span style={{
              fontSize: '0.65rem', padding: '0.1rem 0.4rem',
              background: `${cfg.color}22`, color: cfg.color,
              borderRadius: '999px', fontWeight: 700, flexShrink: 0, letterSpacing: '0.04em'
            }}>
              {evt.severity}
            </span>
          </div>
        );
      })}
    </div>
  );
}
