/**
 * SecurityStatus.jsx
 * 
 * Small pill-shaped status badge shown in the top navbar of Interview.
 * Shows: 🔐 SECURE MODE | ● Protected
 * Clicking opens a detailed panel.
 */
import React, { useState } from 'react';
import { Shield, ShieldOff, X, CheckCircle, AlertTriangle, Wifi, WifiOff } from 'lucide-react';

export default function SecurityStatus({
  enabled, isFullscreen, isFocused, violationScore,
  isLocked, isConnected, settings
}) {
  const [open, setOpen] = useState(false);

  if (!enabled) return null;

  const statusColor = isLocked ? '#ef4444' : violationScore >= (settings?.warningThreshold || 3) ? '#f97316' : '#10b981';
  const label       = isLocked ? '🔒 LOCKED' : '🔐 SECURE MODE';

  return (
    <>
      {/* Pill badge */}
      <button
        onClick={() => setOpen(o => !o)}
        style={{
          display: 'flex', alignItems: 'center', gap: '0.4rem',
          padding: '0.35rem 0.75rem',
          background: `${statusColor}18`,
          border: `1px solid ${statusColor}44`,
          borderRadius: 'var(--radius-full)',
          color: statusColor, fontSize: '0.75rem', fontWeight: 700,
          cursor: 'pointer',
          transition: 'all var(--transition-fast)',
          animation: isLocked ? 'pulse-glow 1.5s infinite' : 'none',
          letterSpacing: '0.03em'
        }}
      >
        {enabled ? <Shield size={13} /> : <ShieldOff size={13} />}
        {label}
        <span style={{
          width: 6, height: 6, borderRadius: '50%',
          background: statusColor,
          boxShadow: `0 0 6px ${statusColor}`,
          display: 'inline-block',
          animation: 'pulse-glow 2s infinite'
        }} />
      </button>

      {/* Status dropdown panel */}
      {open && (
        <div style={{
          position: 'fixed', top: '3.5rem', right: '1rem', zIndex: 9000,
          width: 280,
        }} className="animate-fade-in">
          <div className="glass-panel" style={{
            padding: '1.25rem',
            border: '1px solid rgba(99,102,241,0.25)',
            boxShadow: '0 16px 48px rgba(0,0,0,0.6)',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700, fontSize: '0.9rem' }}>
                <Shield size={16} color="#6366f1" /> Security Status
              </div>
              <button onClick={() => setOpen(false)} style={{ color: 'var(--text-tertiary)', display: 'flex' }}>
                <X size={16} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
              <StatusRow label="Fullscreen"  ok={isFullscreen} />
              <StatusRow label="Focus"       ok={isFocused} />
              <StatusRow label="Connection"  ok={isConnected} />
              <StatusRow label="Clipboard"   ok={settings?.clipboardPolicy !== 'BLOCK'} label2={settings?.clipboardPolicy} />
              <StatusRow label="Session"     ok={!isLocked} label2={isLocked ? 'LOCKED' : 'ACTIVE'} />
            </div>

            <div style={{
              marginTop: '1rem', paddingTop: '1rem',
              borderTop: '1px solid var(--border-light)',
              display: 'flex', justifyContent: 'space-between', alignItems: 'center'
            }}>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Violation Score</span>
              <span style={{
                fontWeight: 700, fontSize: '1rem',
                color: violationScore === 0 ? 'var(--success)' : violationScore < 4 ? '#f59e0b' : '#ef4444'
              }}>
                {violationScore}
              </span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function StatusRow({ label, ok, label2 }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.825rem' }}>
      <span style={{ color: 'var(--text-secondary)' }}>{label}</span>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
        {label2 && <span style={{ color: 'var(--text-tertiary)', fontSize: '0.75rem' }}>{label2}</span>}
        {ok
          ? <CheckCircle size={14} color="var(--success)" />
          : <AlertTriangle size={14} color="var(--error)" />
        }
      </div>
    </div>
  );
}
