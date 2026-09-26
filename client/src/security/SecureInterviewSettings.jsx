/**
 * SecureInterviewSettings.jsx
 * 
 * Modal shown to the INTERVIEWER before enabling Secure Interview Mode.
 * Allows full configuration of all security settings.
 */
import React, { useState } from 'react';
import { Shield, X, Check } from 'lucide-react';

const DEFAULT_SETTINGS = {
  isSecureMode:         true,
  tabMonitoring:        true,
  focusMonitoring:      true,
  fullscreenRequired:   false,
  clipboardPolicy:      'WARN',
  shortcutMonitoring:   true,
  rightClickProtection: true,
  navMonitoring:        true,
  idleDetection:        true,
  idleTimeoutMinutes:   5,
  warningThreshold:     3,
  lockThreshold:        5,
};

export default function SecureInterviewSettings({ onStart, onCancel }) {
  const [settings, setSettings] = useState({ ...DEFAULT_SETTINGS });

  const toggle = (key) => setSettings(s => ({ ...s, [key]: !s[key] }));
  const set    = (key, val) => setSettings(s => ({ ...s, [key]: val }));

  const boolFields = [
    { key: 'tabMonitoring',        label: 'Tab switch monitoring' },
    { key: 'focusMonitoring',      label: 'Window focus monitoring' },
    { key: 'fullscreenRequired',   label: 'Require fullscreen' },
    { key: 'shortcutMonitoring',   label: 'Keyboard shortcut monitoring' },
    { key: 'rightClickProtection', label: 'Right-click protection' },
    { key: 'navMonitoring',        label: 'Page navigation monitoring' },
    { key: 'idleDetection',        label: 'Idle detection' },
  ];

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 10000,
      background: 'rgba(10,10,14,0.92)',
      backdropFilter: 'blur(16px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: '1rem'
    }}>
      <div className="glass-panel animate-fade-in" style={{
        width: '100%', maxWidth: '520px', maxHeight: '90vh',
        display: 'flex', flexDirection: 'column',
        border: '1px solid rgba(99,102,241,0.3)',
        boxShadow: '0 32px 80px rgba(0,0,0,0.7)',
      }}>
        {/* Header */}
        <div style={{
          padding: '1.5rem',
          borderBottom: '1px solid var(--border-light)',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{
              width: 40, height: 40, borderRadius: '50%',
              background: 'rgba(99,102,241,0.15)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: '0 0 20px rgba(99,102,241,0.3)'
            }}>
              <Shield size={20} color="#6366f1" />
            </div>
            <div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Secure Interview Settings</h3>
              <p style={{ color: 'var(--text-tertiary)', fontSize: '0.75rem' }}>Configure monitoring policies</p>
            </div>
          </div>
          <button onClick={onCancel} style={{ color: 'var(--text-tertiary)', display: 'flex' }}>
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          
          {/* Boolean toggles */}
          <section>
            <h4 style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '0.75rem' }}>
              Monitoring Features
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {boolFields.map(({ key, label }) => (
                <label key={key} style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  padding: '0.6rem 0.875rem',
                  background: settings[key] ? 'rgba(99,102,241,0.06)' : 'rgba(0,0,0,0.15)',
                  border: `1px solid ${settings[key] ? 'rgba(99,102,241,0.25)' : 'var(--border-light)'}`,
                  borderRadius: 'var(--radius-sm)',
                  cursor: 'pointer',
                  transition: 'all var(--transition-fast)',
                }}>
                  <span style={{ fontSize: '0.875rem' }}>{label}</span>
                  <Toggle checked={settings[key]} onChange={() => toggle(key)} />
                </label>
              ))}
            </div>
          </section>

          {/* Clipboard Policy */}
          <section>
            <h4 style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '0.75rem' }}>
              Clipboard Policy
            </h4>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              {['ALLOW','WARN','BLOCK'].map(p => (
                <button key={p} onClick={() => set('clipboardPolicy', p)} style={{
                  flex: 1, padding: '0.6rem', fontSize: '0.825rem', fontWeight: 600,
                  borderRadius: 'var(--radius-sm)',
                  background: settings.clipboardPolicy === p ? 'rgba(99,102,241,0.2)' : 'rgba(0,0,0,0.2)',
                  border: `1px solid ${settings.clipboardPolicy === p ? 'var(--accent-primary)' : 'var(--border-light)'}`,
                  color: settings.clipboardPolicy === p ? 'var(--accent-primary)' : 'var(--text-secondary)',
                  cursor: 'pointer', transition: 'all var(--transition-fast)',
                }}>
                  {p}
                </button>
              ))}
            </div>
          </section>

          {/* Thresholds */}
          <section>
            <h4 style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '0.75rem' }}>
              Violation Thresholds
            </h4>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.75rem' }}>
              <NumField label="Warning at" value={settings.warningThreshold} min={1} max={20}
                onChange={v => set('warningThreshold', v)} />
              <NumField label="Lock at" value={settings.lockThreshold} min={1} max={30}
                onChange={v => set('lockThreshold', v)} />
              <NumField label="Idle (min)" value={settings.idleTimeoutMinutes} min={1} max={60}
                onChange={v => set('idleTimeoutMinutes', v)} />
            </div>
          </section>
        </div>

        {/* Footer */}
        <div style={{
          padding: '1.25rem 1.5rem',
          borderTop: '1px solid var(--border-light)',
          display: 'flex', gap: '0.75rem'
        }}>
          <button className="btn-secondary" onClick={onCancel} style={{ flex: 1 }}>Cancel</button>
          <button
            className="btn-primary"
            onClick={() => onStart(settings)}
            style={{ flex: 2, gap: '0.5rem' }}
          >
            <Shield size={16} />
            Activate Secure Mode
          </button>
        </div>
      </div>
    </div>
  );
}

function Toggle({ checked, onChange }) {
  return (
    <div onClick={onChange} style={{
      width: 40, height: 22, borderRadius: '999px',
      background: checked ? 'var(--accent-primary)' : 'rgba(255,255,255,0.1)',
      border: `1px solid ${checked ? 'var(--accent-primary)' : 'var(--border-light)'}`,
      position: 'relative', cursor: 'pointer',
      transition: 'all var(--transition-fast)',
      flexShrink: 0
    }}>
      <div style={{
        position: 'absolute', top: 2, left: checked ? 20 : 2,
        width: 16, height: 16, borderRadius: '50%',
        background: 'white',
        transition: 'left var(--transition-fast)',
        boxShadow: '0 1px 4px rgba(0,0,0,0.3)'
      }} />
    </div>
  );
}

function NumField({ label, value, min, max, onChange }) {
  return (
    <div>
      <label style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', display: 'block', marginBottom: '0.35rem' }}>
        {label}
      </label>
      <input
        type="number" min={min} max={max} value={value}
        onChange={e => onChange(Number(e.target.value))}
        className="input-field"
        style={{ padding: '0.5rem', textAlign: 'center', fontWeight: 600 }}
      />
    </div>
  );
}
