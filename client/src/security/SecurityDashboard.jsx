/**
 * SecurityDashboard.jsx
 *
 * Full-featured interviewer security monitoring panel.
 * Shows: Security Overview, Participant live status, Security Timeline,
 * Session management controls (unlock / revoke).
 */
import React, { useState } from 'react';
import {
  Shield, ShieldOff, Lock, Unlock, Users, AlertTriangle,
  Activity, Eye, Maximize, Clipboard, Wifi, RefreshCw, X
} from 'lucide-react';
import SecurityTimeline from './SecurityTimeline';

const SEVERITY_COLOR = {
  INFO:'#3b82f6', LOW:'#f59e0b', MEDIUM:'#f97316', HIGH:'#ef4444', CRITICAL:'#dc2626'
};

export default function SecurityDashboard({
  interviewId, events, liveParticipants,
  violationScore, isSessionLocked,
  onUnlock, onClose,
  settings
}) {
  const [activeTab, setActiveTab] = useState('overview');

  const totalViolations = events.filter(e => ['MEDIUM','HIGH','CRITICAL'].includes(e.severity)).length;
  const totalWarnings   = events.filter(e => e.severity === 'LOW').length;
  const securityScore   = Math.max(0, 100 - violationScore * 5);

  const scoreColor = securityScore >= 80 ? '#10b981' : securityScore >= 50 ? '#f59e0b' : '#ef4444';

  const participants = Object.values(liveParticipants).filter(p => p.role !== 'interviewer');
  const candidate = participants[0];

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 9950,
      background: 'rgba(10,10,14,0.92)',
      backdropFilter: 'blur(20px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: '1rem'
    }}>
      <div className="glass-panel animate-fade-in" style={{
        width: '100%', maxWidth: '860px', maxHeight: '90vh',
        display: 'flex', flexDirection: 'column',
        border: '1px solid rgba(99,102,241,0.25)',
        boxShadow: '0 32px 80px rgba(0,0,0,0.7)',
      }}>
        {/* Header */}
        <div style={{
          padding: '1.25rem 1.5rem',
          borderBottom: '1px solid var(--border-light)',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          background: 'var(--bg-surface)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{
              width: 36, height: 36, borderRadius: '50%',
              background: 'rgba(99,102,241,0.15)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: '0 0 16px rgba(99,102,241,0.3)'
            }}>
              <Shield size={20} color="#6366f1" />
            </div>
            <div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Security Dashboard</h3>
              <p style={{ color: 'var(--text-tertiary)', fontSize: '0.75rem' }}>
                Interview: {interviewId?.substring(0,12)}...
              </p>
            </div>
          </div>
          <button onClick={onClose} style={{ color: 'var(--text-tertiary)', display: 'flex', padding: '0.25rem' }}>
            <X size={20} />
          </button>
        </div>

        {/* Tabs */}
        <div style={{
          display: 'flex', gap: '0', borderBottom: '1px solid var(--border-light)',
          background: 'var(--bg-surface)'
        }}>
          {['overview','timeline','participants','settings'].map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab)} style={{
              padding: '0.75rem 1.25rem', fontSize: '0.825rem', fontWeight: 600,
              color: activeTab === tab ? 'var(--accent-primary)' : 'var(--text-secondary)',
              borderBottom: activeTab === tab ? '2px solid var(--accent-primary)' : '2px solid transparent',
              transition: 'all var(--transition-fast)', textTransform: 'capitalize',
              background: 'none',
            }}>
              {tab}
            </button>
          ))}
        </div>

        {/* Body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '1.5rem' }}>

          {/* OVERVIEW TAB */}
          {activeTab === 'overview' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              {/* Score row */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '1rem' }}>
                <MetricCard title="Security Score" value={`${securityScore}`} sub="/100" color={scoreColor} />
                <MetricCard title="Violations" value={totalViolations} color={totalViolations > 0 ? '#ef4444':'#10b981'} />
                <MetricCard title="Warnings" value={totalWarnings} color={totalWarnings > 0 ? '#f59e0b':'#10b981'} />
                <MetricCard title="Events" value={events.length} color="#6366f1" />
              </div>

              {/* Status row */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <StatusCard
                  title="Candidate"
                  value={candidate?.username || 'Not connected'}
                  icon={<Users size={16} />}
                  status={candidate?.status === 'CONNECTED' ? 'ACTIVE' : 'OFFLINE'}
                />
                <StatusCard
                  title="Session"
                  value={isSessionLocked ? 'LOCKED 🔒' : 'ACTIVE 🟢'}
                  icon={isSessionLocked ? <Lock size={16} /> : <Unlock size={16} />}
                  status={isSessionLocked ? 'LOCKED' : 'ACTIVE'}
                  action={isSessionLocked && (
                    <button className="btn-primary" onClick={() => onUnlock?.()} style={{ padding: '0.4rem 0.875rem', fontSize: '0.8rem' }}>
                      Unlock Session
                    </button>
                  )}
                />
                <StatusCard
                  title="Fullscreen"
                  value={candidate?.fullscreen ? 'Active' : 'Inactive'}
                  icon={<Maximize size={16} />}
                  status={candidate?.fullscreen ? 'ACTIVE' : 'WARN'}
                />
                <StatusCard
                  title="Focus"
                  value={candidate?.focused ? 'Active' : 'Away'}
                  icon={<Eye size={16} />}
                  status={candidate?.focused !== false ? 'ACTIVE' : 'WARN'}
                />
              </div>

              {/* Recent events preview */}
              <div>
                <h4 style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  Recent Activity
                </h4>
                <SecurityTimeline events={events.slice(0,8)} maxHeight="220px" />
              </div>
            </div>
          )}

          {/* TIMELINE TAB */}
          {activeTab === 'timeline' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <h4 style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  Full Security Timeline ({events.length} events)
                </h4>
              </div>
              <SecurityTimeline events={events} maxHeight="500px" />
            </div>
          )}

          {/* PARTICIPANTS TAB */}
          {activeTab === 'participants' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {participants.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-tertiary)' }}>
                  <Users size={36} style={{ opacity: 0.3, marginBottom: '1rem' }} />
                  <p>No participants connected yet.</p>
                </div>
              ) : participants.map((p, i) => (
                <div key={i} className="glass-panel" style={{
                  padding: '1.25rem',
                  border: '1px solid var(--border-light)',
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center'
                }}>
                  <div>
                    <div style={{ fontWeight: 600, marginBottom: '0.25rem' }}>{p.username}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>
                      Status: {p.status} · Fullscreen: {p.fullscreen ? '✓' : '✗'} · Focus: {p.focused !== false ? '✓' : '✗'}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button className="btn-primary" onClick={() => onUnlock?.(p.sessionId)} style={{ padding: '0.4rem 0.875rem', fontSize: '0.8rem' }}>
                      <Unlock size={14} /> Unlock
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* SETTINGS TAB */}
          {activeTab === 'settings' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div className="glass-panel" style={{ padding: '1.5rem', border: '1px solid var(--border-light)' }}>
                <h4 style={{ marginBottom: '1rem', color: 'var(--text-secondary)', fontSize: '0.8rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  Active Security Settings
                </h4>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  {settings && Object.entries(settings).map(([k,v]) => (
                    <div key={k} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.825rem', padding: '0.5rem 0', borderBottom: '1px solid var(--border-light)' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>{k}</span>
                      <span style={{ color: v === true ? '#10b981' : v === false ? '#ef4444' : '#6366f1', fontWeight: 600 }}>
                        {String(v)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function MetricCard({ title, value, sub, color }) {
  return (
    <div className="glass-panel" style={{
      padding: '1rem', textAlign: 'center',
      border: `1px solid ${color}22`,
      background: `${color}08`,
      transition: 'transform var(--transition-fast)',
    }}
    onMouseEnter={e => e.currentTarget.style.transform='translateY(-2px)'}
    onMouseLeave={e => e.currentTarget.style.transform='translateY(0)'}
    >
      <div style={{ color: 'var(--text-tertiary)', fontSize: '0.7rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '0.5rem' }}>
        {title}
      </div>
      <div style={{ fontSize: '2rem', fontWeight: 800, color }}>
        {value}<span style={{ fontSize: '1rem', color: 'var(--text-tertiary)' }}>{sub}</span>
      </div>
    </div>
  );
}

function StatusCard({ title, value, icon, status, action }) {
  const colors = { ACTIVE: '#10b981', WARN: '#f59e0b', LOCKED: '#ef4444', OFFLINE: '#6b7280' };
  const color = colors[status] || '#6366f1';
  return (
    <div className="glass-panel" style={{
      padding: '1rem',
      border: `1px solid ${color}22`,
      display: 'flex', flexDirection: 'column', gap: '0.5rem'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-secondary)', fontSize: '0.75rem', fontWeight: 600, textTransform: 'uppercase' }}>
        {icon} {title}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontWeight: 600, color }}>{value}</span>
        {action}
      </div>
    </div>
  );
}
