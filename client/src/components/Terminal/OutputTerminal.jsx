import React from 'react';
import { Terminal } from 'lucide-react';

export default function OutputTerminal({ output, error, loading, stdin, setStdin }) {
  return (
    <div style={{
      height: '30vh',
      minHeight: '250px',
      backgroundColor: '#000000',
      borderTop: '1px solid var(--border-light)',
      display: 'flex',
      flexDirection: 'column',
      fontFamily: 'var(--font-mono)'
    }}>
      <div style={{
        padding: '0.5rem 1rem',
        backgroundColor: 'var(--bg-elevated)',
        borderBottom: '1px solid var(--border-light)',
        display: 'flex',
        alignItems: 'center',
        gap: '2rem',
        fontSize: '0.875rem',
        color: 'var(--text-secondary)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flex: 1 }}>
          <Terminal size={14} />
          <span>Custom Input (stdin)</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flex: 1 }}>
          <Terminal size={14} />
          <span>Execution Output</span>
        </div>
      </div>
      
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        {/* Custom Input */}
        <div style={{
          flex: 1, borderRight: '1px solid var(--border-light)',
          display: 'flex', flexDirection: 'column'
        }}>
          <textarea
            value={stdin || ''}
            onChange={(e) => setStdin && setStdin(e.target.value)}
            placeholder="Type standard input here (e.g. inputs for your python code)"
            style={{
              flex: 1, backgroundColor: 'transparent',
              border: 'none', color: '#e5e5e5',
              padding: '1rem', outline: 'none',
              fontFamily: 'var(--font-mono)',
              fontSize: '0.875rem', resize: 'none'
            }}
          />
        </div>

        {/* Output */}
        <div style={{
          padding: '1rem', flex: 1, overflowY: 'auto',
          color: error ? 'var(--error)' : '#e5e5e5',
          fontSize: '0.875rem', whiteSpace: 'pre-wrap', wordBreak: 'break-all'
        }}>
          {loading ? (
            <div className="glow-animation" style={{ color: 'var(--accent-primary)' }}>Executing code...</div>
          ) : error ? (
            <div>{error}</div>
          ) : output ? (
            <div>{output}</div>
          ) : (
            <div style={{ color: 'var(--text-tertiary)' }}>Ready. Run your code to see output here.</div>
          )}
        </div>
      </div>
    </div>
  );
}
