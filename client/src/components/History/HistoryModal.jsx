import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { X, History as HistoryIcon, RotateCcw, Clock, Code, Check } from 'lucide-react';
import { BACKEND_URL } from '../../config';

export default function HistoryModal({ isOpen, onClose, roomId, onRestore }) {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [restoredId, setRestoredId] = useState(null);

  useEffect(() => {
    if (!isOpen || !roomId) return;
    fetchHistory();
  }, [isOpen, roomId]);

  const fetchHistory = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await axios.get(`${BACKEND_URL}/api/history/${roomId}`);
      setHistory(response.data);
    } catch (err) {
      console.error('Failed to load history:', err);
      setError('Failed to load room history snapshots');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const handleRestore = (code, index) => {
    onRestore(code);
    setRestoredId(index);
    setTimeout(() => {
      setRestoredId(null);
      onClose();
    }, 800);
  };

  return (
    <div style={{
      position: 'fixed', inset: 0,
      backgroundColor: 'rgba(10, 10, 14, 0.8)',
      backdropFilter: 'blur(10px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 1000, padding: '1rem'
    }}>
      <div className="glass-panel animate-fade-in" style={{
        width: '100%', maxWidth: '650px',
        maxHeight: '85vh', display: 'flex', flexDirection: 'column',
        position: 'relative', overflow: 'hidden'
      }}>
        {/* Header */}
        <div style={{
          padding: '1.25rem 1.5rem',
          borderBottom: '1px solid var(--border-light)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          backgroundColor: 'var(--bg-surface)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <HistoryIcon size={22} color="var(--accent-primary)" />
            <h3 style={{ fontSize: '1.25rem', fontWeight: 600 }}>
              Snapshot History <span style={{ fontSize: '0.875rem', color: 'var(--text-tertiary)' }}>({history.length})</span>
            </h3>
          </div>
          <button 
            onClick={onClose}
            style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', padding: '0.25rem' }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Content Body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-secondary)' }}>
              <div className="glow-animation" style={{ color: 'var(--accent-primary)', fontWeight: 600 }}>Loading snapshots...</div>
            </div>
          ) : error ? (
            <div style={{ color: 'var(--error)', textAlign: 'center', padding: '2rem' }}>{error}</div>
          ) : history.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-tertiary)' }}>
              <HistoryIcon size={40} style={{ opacity: 0.3, marginBottom: '1rem' }} />
              <p>No snapshots saved for this room yet.</p>
              <p style={{ fontSize: '0.875rem', marginTop: '0.5rem' }}>Click "Save History Snapshot" in the room header to create one.</p>
            </div>
          ) : (
            history.map((snapshot, index) => (
              <div 
                key={index} 
                className="glass-panel" 
                style={{ 
                  padding: '1.25rem', 
                  backgroundColor: 'var(--bg-elevated)', 
                  border: '1px solid var(--border-light)',
                  borderRadius: 'var(--radius-md)',
                  transition: 'border-color 0.2s ease'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <span style={{ 
                      fontWeight: 600, 
                      fontSize: '0.875rem', 
                      color: 'var(--text-primary)',
                      display: 'flex', alignItems: 'center', gap: '0.35rem' 
                    }}>
                      <Code size={14} color="var(--accent-primary)" />
                      {snapshot.username || 'Anonymous'}
                    </span>
                    {snapshot.language && (
                      <span style={{ 
                        fontSize: '0.75rem', 
                        padding: '0.15rem 0.5rem', 
                        backgroundColor: 'rgba(99, 102, 241, 0.15)', 
                        color: 'var(--accent-primary)',
                        borderRadius: '999px',
                        fontWeight: 500
                      }}>
                        {snapshot.language}
                      </span>
                    )}
                  </div>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                    <Clock size={12} />
                    {new Date(snapshot.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  </span>
                </div>

                {/* Code snippet preview */}
                <div style={{
                  backgroundColor: '#000000',
                  padding: '0.75rem 1rem',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: '0.8125rem',
                  fontFamily: 'var(--font-mono)',
                  color: '#e5e5e5',
                  maxHeight: '90px',
                  overflow: 'hidden',
                  position: 'relative',
                  whiteSpace: 'pre-wrap',
                  marginBottom: '1rem',
                  border: '1px solid rgba(255, 255, 255, 0.05)'
                }}>
                  {snapshot.code}
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button
                    className={restoredId === index ? "btn-primary" : "btn-secondary"}
                    onClick={() => handleRestore(snapshot.code, index)}
                    style={{
                      padding: '0.4rem 0.85rem',
                      fontSize: '0.8125rem',
                      display: 'flex', alignItems: 'center', gap: '0.35rem',
                      background: restoredId === index ? 'var(--success)' : undefined
                    }}
                  >
                    {restoredId === index ? (
                      <>
                        <Check size={14} /> Restored!
                      </>
                    ) : (
                      <>
                        <RotateCcw size={14} /> Restore to Editor
                      </>
                    )}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
