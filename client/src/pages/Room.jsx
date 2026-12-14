import React, { useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Play, Settings, History, Check, Video } from 'lucide-react';
import axios from 'axios';
import CodeEditor from '../components/Editor/CodeEditor';
import OutputTerminal from '../components/Terminal/OutputTerminal';
import ChatPanel from '../components/Chat/ChatPanel';
import HistoryModal from '../components/History/HistoryModal';
import LiveKitVideoPanel from '../components/Video/LiveKitVideoPanel';
import { BACKEND_URL } from '../config';

const LANGUAGES = {
  71: { name: 'Python (3.8.1)', value: 'python' },
  63: { name: 'JavaScript (Node.js 12.14.0)', value: 'javascript' },
  54: { name: 'C++ (GCC 9.2.0)', value: 'cpp' },
  62: { name: 'Java (OpenJDK 13.0.1)', value: 'java' }
};

export default function Room() {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const username = localStorage.getItem('username') || 'Anonymous';
  
  const editorRef = useRef(null);
  
  const [languageId, setLanguageId] = useState(63); // Default JS
  const [output, setOutput] = useState('');
  const [error, setError] = useState(null);
  const [stdin, setStdin] = useState('');
  const [isExecuting, setIsExecuting] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [isCallActive, setIsCallActive] = useState(false);

  const handleRunCode = async () => {
    if (!editorRef.current) return;
    const sourceCode = editorRef.current.getValue();
    
    setIsExecuting(true);
    setOutput('');
    setError(null);

    try {
      const response = await axios.post(`${BACKEND_URL}/api/execute/run`, {
        source_code: sourceCode,
        language_id: languageId,
        stdin: stdin
      });

      if (response.data.stderr) {
        setError(response.data.stderr);
      } else if (response.data.compile_output) {
        setError(response.data.compile_output);
      } else {
        setOutput(response.data.stdout || response.data.message || 'Execution finished. No output.');
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to connect to execution server.');
    } finally {
      setIsExecuting(false);
    }
  };

  const handleSaveSnapshot = async () => {
    if (!editorRef.current) return;
    try {
      await axios.post(`${BACKEND_URL}/api/history/save`, {
        roomId,
        username,
        code: editorRef.current.getValue(),
        language: LANGUAGES[languageId].name
      });
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 2000);
    } catch (err) {
      console.error('Failed to save snapshot:', err);
    }
  };

  const handleRestoreCode = (restoredCode) => {
    if (editorRef.current && restoredCode !== undefined) {
      editorRef.current.setValue(restoredCode);
    }
  };

  return (
    <div className="layout-container animate-fade-in">
      {/* Sidebar Panel */}
      <div className="sidebar p-4" style={{ padding: '1rem', display: 'flex', flexDirection: 'column' }}>
        <button className="btn-secondary" onClick={() => navigate('/')} style={{ marginBottom: '1.5rem', padding: '0.5rem', width: 'fit-content' }}>
          <ArrowLeft size={18} />
        </button>
        
        <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '1.25rem' }}>
          Room <span className="gradient-text">{roomId}</span>
        </h3>
        
        <div className="glass-panel" style={{ padding: '1rem', flex: 1, marginBottom: '1rem' }}>
          <h4 style={{ color: 'var(--text-secondary)', marginBottom: '1rem', fontSize: '0.875rem', textTransform: 'uppercase', letterSpacing: '1px' }}>
            Collaboration Space
          </h4>
          <p style={{ color: 'var(--text-tertiary)', fontSize: '0.875rem', lineHeight: '1.6' }}>
            Any code typed here is synchronized instantly via CRDTs.
          </p>
          <div style={{ marginTop: '2rem' }}>
            <h4 style={{ color: 'var(--text-secondary)', marginBottom: '0.5rem', fontSize: '0.875rem' }}>Active User:</h4>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <div style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: 'var(--success)', boxShadow: '0 0 10px var(--success)' }}></div>
              <span style={{ fontWeight: 500 }}>{username}</span>
            </div>
          </div>
        </div>

        <button className="btn-secondary" style={{ width: '100%', justifyContent: 'flex-start', padding: '1rem' }}>
          <Settings size={18} style={{ marginRight: '0.5rem' }} />
          Room Settings
        </button>
      </div>

      {/* Main Workspace */}
      <div className="main-content" style={{ display: 'flex', flexDirection: 'column' }}>
        {/* Top Navbar */}
        <nav style={{ padding: '0.75rem 1.5rem', borderBottom: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-surface)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <select 
              className="input-field" 
              style={{ width: 'auto', padding: '0.5rem', cursor: 'pointer' }}
              value={languageId}
              onChange={(e) => setLanguageId(Number(e.target.value))}
            >
              {Object.entries(LANGUAGES).map(([id, lang]) => (
                <option key={id} value={id}>{lang.name}</option>
              ))}
            </select>
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
            <button 
              className={isCallActive ? "btn-primary" : "btn-secondary"} 
              onClick={() => setIsCallActive(!isCallActive)}
              style={{ 
                padding: '0.5rem 1rem', 
                borderRadius: 'var(--radius-sm)', 
                display: 'flex', 
                alignItems: 'center', 
                gap: '0.4rem',
                backgroundColor: isCallActive ? 'rgba(16, 185, 129, 0.2)' : undefined,
                borderColor: isCallActive ? '#10B981' : undefined,
                color: isCallActive ? '#10B981' : undefined
              }}
              title="Toggle Live Audio & Video Call"
            >
              <Video size={16} /> {isCallActive ? 'Call Active' : 'Start Call'}
            </button>
            <button 
              className="btn-secondary" 
              onClick={() => setIsHistoryOpen(true)}
              style={{ padding: '0.5rem 1rem', borderRadius: 'var(--radius-sm)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}
            >
              <History size={16} /> View History
            </button>
            <button 
              className="btn-secondary" 
              onClick={handleSaveSnapshot}
              style={{ padding: '0.5rem 1rem', borderRadius: 'var(--radius-sm)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}
            >
              {saveSuccess ? <Check size={16} color="var(--success)" /> : null}
              {saveSuccess ? 'Snapshot Saved!' : 'Save Snapshot'}
            </button>
            <button 
              className="btn-primary" 
              onClick={handleRunCode}
              disabled={isExecuting}
              style={{ padding: '0.5rem 1.25rem', borderRadius: 'var(--radius-sm)', opacity: isExecuting ? 0.7 : 1 }}
            >
               <Play size={16} /> {isExecuting ? 'Running...' : 'Run Code'}
            </button>
          </div>
        </nav>

        {/* Editor Area */}
        <div style={{ flex: 1, backgroundColor: 'var(--bg-base)', position: 'relative' }}>
          <CodeEditor 
            ref={editorRef} 
            roomId={roomId} 
            username={username} 
            language={LANGUAGES[languageId].value} 
          />
        </div>

        {/* Output Terminal Area */}
        <OutputTerminal output={output} error={error} loading={isExecuting} stdin={stdin} setStdin={setStdin} />
      </div>

      {/* Right Sidebar - Chat */}
      <div style={{ width: '300px', flexShrink: 0 }}>
        <ChatPanel roomId={roomId} username={username} />
      </div>

      {/* Live Video & Audio Call Panel */}
      {isCallActive && (
        <LiveKitVideoPanel
          roomId={roomId}
          username={username}
          role="collaborator"
          onClose={() => setIsCallActive(false)}
        />
      )}

      {/* History Modal */}
      <HistoryModal 
        isOpen={isHistoryOpen} 
        onClose={() => setIsHistoryOpen(false)} 
        roomId={roomId}
        onRestore={handleRestoreCode}
      />
    </div>
  );
}

