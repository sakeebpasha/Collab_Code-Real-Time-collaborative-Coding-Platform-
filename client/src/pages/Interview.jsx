import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Play, Clock, Lock, CheckCircle, Target, Zap,
  History, Shield, ShieldOff, Activity, Video, Edit3
} from 'lucide-react';
import axios from 'axios';
import io from 'socket.io-client';
import CodeEditor from '../components/Editor/CodeEditor';
import OutputTerminal from '../components/Terminal/OutputTerminal';
import ChatPanel from '../components/Chat/ChatPanel';
import HistoryModal from '../components/History/HistoryModal';
import LiveKitVideoPanel from '../components/Video/LiveKitVideoPanel';
import EditQuestionModal, { PRESET_PROBLEMS } from '../components/Interview/EditQuestionModal';
import { BACKEND_URL } from '../config';

// ── Security Layer ────────────────────────────────────────────────────────────
import { useSecurityMonitor } from '../security/useSecurityMonitor';
import { useBrowserMonitors } from '../security/useBrowserMonitors';
import SecurityStatus from '../security/SecurityStatus';
import SecurityDashboard from '../security/SecurityDashboard';
import SecureInterviewSettings from '../security/SecureInterviewSettings';
import {
  FullscreenGate,
  SecurityWarningToast,
  SessionLockedModal,
  ViolationWarningModal,
  IdleWarningToast
} from '../security/SecurityWarning';

const LANGUAGES = {
  71: { name: 'Python (3.8.1)',              value: 'python'     },
  63: { name: 'JavaScript (Node.js 12.14.0)',value: 'javascript' },
  54: { name: 'C++ (GCC 9.2.0)',             value: 'cpp'        },
  62: { name: 'Java (OpenJDK 13.0.1)',       value: 'java'       },
};

export default function Interview() {
  const { roomId } = useParams();
  const navigate   = useNavigate();
  const username   = localStorage.getItem('username') || 'Anonymous';

  const editorRef = useRef(null);
  const socketRef = useRef(null);

  // ── Existing state ────────────────────────────────────────────────────────
  const [role,            setRole]            = useState(null);
  const [languageId,      setLanguageId]      = useState(63);
  const [output,          setOutput]          = useState('');
  const [error,           setError]           = useState(null);
  const [stdin,           setStdin]           = useState('');
  const [isExecuting,     setIsExecuting]     = useState(false);
  const [isLocked,        setIsLocked]        = useState(false);
  const [evaluationReport,setEvaluationReport]= useState(null);
  const [isEvaluating,    setIsEvaluating]    = useState(false);
  const [isHistoryOpen,   setIsHistoryOpen]   = useState(false);
  const [isCallActive,    setIsCallActive]    = useState(false);
  const [timeLeft,        setTimeLeft]        = useState(2700);
  const [currentProblem,  setCurrentProblem]  = useState(PRESET_PROBLEMS[0]);
  const [isEditQuestionOpen, setIsEditQuestionOpen] = useState(false);

  // ── Security state ────────────────────────────────────────────────────────
  const [secureMode,       setSecureMode]       = useState(false);
  const [showSettings,     setShowSettings]     = useState(false);
  const [showDashboard,    setShowDashboard]    = useState(false);
  const [pendingToast,     setPendingToast]     = useState(null);
  const [showViolationWarn,setShowViolationWarn]= useState(false);
  const [lastWarningScore, setLastWarningScore] = useState(0);
  const toastQueueRef = useRef([]);

  // ── Central security monitor ──────────────────────────────────────────────
  const security = useSecurityMonitor({
    interviewId: roomId,
    username,
    role,
    enabled: secureMode && !!role,
  });

  // ── Browser monitors (activated only when secure mode is ON and candidate) ─
  const browser = useBrowserMonitors({
    settings:    security.settings,
    reportEvent: security.reportEvent,
    sendStatusPing: security.sendStatusPing,
    enabled: secureMode && role === 'candidate',
  });

  // ── Sync server lock state with local lock ────────────────────────────────
  useEffect(() => {
    if (security.isLocked) setIsLocked(true);
  }, [security.isLocked]);

  // ── Show violation warning when score crosses warningThreshold ────────────
  useEffect(() => {
    if (!secureMode) return;
    const wt = security.settings?.warningThreshold || 3;
    if (security.violationScore >= wt && security.violationScore > lastWarningScore) {
      setLastWarningScore(security.violationScore);
      setShowViolationWarn(true);
    }
  }, [secureMode, security.violationScore, security.settings?.warningThreshold, lastWarningScore]);

  // ── Queue and show security toasts (for candidate) ────────────────────────
  const showToast = useCallback((event) => {
    if (role !== 'candidate') return;
    toastQueueRef.current.push(event);
    if (!pendingToast) setPendingToast(toastQueueRef.current.shift());
  }, [role, pendingToast]);

  useEffect(() => {
    if (!secureMode || !security.events.length) return;
    const latest = security.events[0];
    if (latest && role === 'candidate') showToast(latest);
  }, [security.events[0]?.timestamp]);

  const dismissToast = useCallback(() => {
    setPendingToast(null);
    if (toastQueueRef.current.length > 0) {
      setTimeout(() => setPendingToast(toastQueueRef.current.shift()), 300);
    }
  }, []);

  // ── Existing socket (room-lock sync) ──────────────────────────────────────
  useEffect(() => {
    if (!role) return;
    const socket = io(BACKEND_URL);
    socketRef.current = socket;
    socket.emit('join-room-presence', { roomId, username: `${username} (${role})`, color: '#6366f1' });
    socket.on('room-lock-changed', ({ isLocked: s }) => setIsLocked(s));
    socket.on('interview-question-updated', (updatedProblem) => {
      if (updatedProblem && updatedProblem.title) {
        setCurrentProblem(updatedProblem);
      }
    });
    return () => { 
      socket.off('room-lock-changed'); 
      socket.off('interview-question-updated');
      socket.disconnect(); 
    };
  }, [roomId, role, username]);

  const handleSaveQuestion = (newProblem) => {
    setCurrentProblem(newProblem);
    if (socketRef.current) {
      socketRef.current.emit('update-interview-question', { roomId, problem: newProblem });
    }
  };

  const handleToggleLock = () => {
    const next = !isLocked;
    setIsLocked(next);
    if (socketRef.current) socketRef.current.emit('toggle-lock', { roomId, isLocked: next });
  };

  // ── Timer ─────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!role) return;
    const t = setInterval(() => {
      setTimeLeft(p => { if (p <= 1) { setIsLocked(true); return 0; } return p - 1; });
    }, 1000);
    return () => clearInterval(t);
  }, [role]);

  const formatTime = (s) => `${Math.floor(s/60)}:${(s%60)<10?'0':''}${s%60}`;

  // ── Code execution ────────────────────────────────────────────────────────
  const handleRunCode = async () => {
    if (!editorRef.current) return;
    const sourceCode = editorRef.current.getValue();
    setIsExecuting(true); setOutput(''); setError(null);
    try {
      const res = await axios.post(`${BACKEND_URL}/api/execute/run`, {
        source_code: sourceCode, language_id: languageId, stdin
      });
      if (res.data.stderr) setError(res.data.stderr);
      else if (res.data.compile_output) setError(res.data.compile_output);
      else setOutput(res.data.stdout || res.data.message || 'Execution finished. No output.');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to connect to execution server.');
    } finally {
      setIsExecuting(false);
    }
    try {
      await axios.post(`${BACKEND_URL}/api/history/save`, {
        roomId, username: `${username} (${role})`,
        code: sourceCode, language: LANGUAGES[languageId].name
      });
    } catch {}
  };

  const handleRestoreCode = (code) => {
    if (editorRef.current && code !== undefined) editorRef.current.setValue(code);
  };

  const handleSubmitInterview = async () => {
    if (!editorRef.current) return;
    setIsLocked(true); setIsEvaluating(true); setTimeLeft(0);
    try {
      const res = await axios.post(`${BACKEND_URL}/api/ai/evaluate`, {
        source_code: editorRef.current.getValue(),
        language: LANGUAGES[languageId].name,
        problem_statement: `${currentProblem.title}: ${currentProblem.description} Example input: ${currentProblem.exampleInput || ''}`
      });
      setEvaluationReport(res.data.report);
      await axios.post(`${BACKEND_URL}/api/history/save`, {
        roomId, username: `${username} (Final Submission)`,
        code: editorRef.current.getValue(), language: LANGUAGES[languageId].name
      });
    } catch (err) {
      console.error(err);
      alert('Failed to generate AI evaluation.');
    } finally {
      setIsEvaluating(false);
    }
  };

  // ── Start secure mode (interviewer only) ──────────────────────────────────
  const handleActivateSecureMode = async (settingsFromModal) => {
    setShowSettings(false);
    const sid = await security.startSession(settingsFromModal);
    if (sid) {
      security.updateSettings(settingsFromModal);
      setSecureMode(true);
    }
  };

  // ── Role selection screen ─────────────────────────────────────────────────
  if (!role) {
    return (
      <div className="layout-container animate-fade-in" style={{ alignItems: 'center', justifyContent: 'center' }}>
        <div className="glass-panel" style={{ padding: '3rem', textAlign: 'center', maxWidth: '400px', width: '100%' }}>
          <div style={{ marginBottom: '1.5rem' }}>
            <Shield size={48} color="var(--accent-primary)" style={{ margin: '0 auto', display: 'block', marginBottom: '1rem' }} />
            <h2 style={{ marginBottom: '0.5rem' }}>Select your role</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
              Your role determines your permissions and monitoring level.
            </p>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <button className="btn-primary" onClick={() => setRole('interviewer')} style={{ justifyContent: 'center', padding: '1rem' }}>
              <Shield size={18} /> I am the Interviewer
            </button>
            <button className="btn-secondary" onClick={() => setRole('candidate')} style={{ justifyContent: 'center', padding: '1rem' }}>
              I am the Candidate
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── Fullscreen gate (candidate, fullscreen required, not in fullscreen) ────
  const needsFullscreen = secureMode && role === 'candidate' &&
    security.settings?.fullscreenRequired && !browser.isFullscreen;

  return (
    <div className="layout-container animate-fade-in">
      {/* ── Security Overlays ── */}
      {needsFullscreen && <FullscreenGate onEnter={browser.requestFullscreen} />}
      {secureMode && security.isLocked && role === 'candidate' && (
        <SessionLockedModal violationScore={security.violationScore} />
      )}
      {showViolationWarn && role === 'candidate' && (
        <ViolationWarningModal
          count={security.violationScore}
          threshold={security.settings?.lockThreshold || 5}
          onDismiss={() => setShowViolationWarn(false)}
        />
      )}
      {pendingToast && secureMode && role === 'candidate' && (
        <SecurityWarningToast event={pendingToast} onDismiss={dismissToast} />
      )}
      {browser.idleStatus === 'IDLE_WARNING' && secureMode && role === 'candidate' && (
        <IdleWarningToast />
      )}
      {showSettings && role === 'interviewer' && (
        <SecureInterviewSettings onStart={handleActivateSecureMode} onCancel={() => setShowSettings(false)} />
      )}
      {showDashboard && role === 'interviewer' && (
        <SecurityDashboard
          interviewId={roomId}
          events={security.events}
          liveParticipants={security.liveParticipants}
          violationScore={security.violationScore}
          isSessionLocked={isLocked}
          onUnlock={() => {
            security.unlockSession(security.sessionId);
            setIsLocked(false);
          }}
          onClose={() => setShowDashboard(false)}
          settings={security.settings}
        />
      )}

      {/* ── Problem Sidebar ── */}
      <div className="sidebar p-4" style={{ display: 'flex', flexDirection: 'column', borderRight: '1px solid var(--border-light)', backgroundColor: 'var(--bg-surface)' }}>
        <div style={{ padding: '1.5rem', borderBottom: '1px solid var(--border-light)' }}>
          <button className="btn-secondary" onClick={() => navigate('/')} style={{ padding: '0.5rem', marginBottom: '1rem' }}>
            <ArrowLeft size={16} /> Exit
          </button>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h3 style={{ fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Target size={20} color="var(--accent-primary)" /> Problem 1
            </h3>
            <div style={{
              display: 'flex', alignItems: 'center', gap: '0.5rem',
              padding: '0.5rem 0.75rem',
              backgroundColor: timeLeft < 300 ? 'rgba(239,68,68,0.1)' : 'rgba(99,102,241,0.1)',
              color: timeLeft < 300 ? 'var(--error)' : 'var(--accent-primary)',
              borderRadius: 'var(--radius-md)', fontWeight: 600, fontFamily: 'var(--font-mono)'
            }}>
              <Clock size={16} /> {formatTime(timeLeft)}
            </div>
          </div>
        </div>

        <div style={{ padding: '1.5rem', flex: 1, overflowY: 'auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
            <h4 style={{ color: 'var(--text-primary)', margin: 0, fontSize: '1.1rem', fontWeight: 700 }}>
              {currentProblem.title}
            </h4>
            <span style={{
              fontSize: '0.725rem',
              fontWeight: 600,
              padding: '2px 8px',
              borderRadius: '6px',
              backgroundColor: currentProblem.difficulty === 'Easy' ? 'rgba(16, 185, 129, 0.2)' : currentProblem.difficulty === 'Medium' ? 'rgba(245, 158, 11, 0.2)' : 'rgba(239, 68, 68, 0.2)',
              color: currentProblem.difficulty === 'Easy' ? '#10B981' : currentProblem.difficulty === 'Medium' ? '#F59E0B' : '#EF4444'
            }}>
              {currentProblem.difficulty}
            </span>
          </div>

          {role === 'interviewer' && (
            <button 
              className="btn-secondary"
              onClick={() => setIsEditQuestionOpen(true)}
              style={{
                width: '100%',
                padding: '0.45rem',
                fontSize: '0.8rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.4rem',
                marginBottom: '1rem',
                borderColor: 'rgba(139, 92, 246, 0.4)',
                color: '#A78BFA'
              }}
            >
              <Edit3 size={14} /> Edit / Change Question
            </button>
          )}

          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', lineHeight: '1.6', marginBottom: '1rem' }}>
            {currentProblem.description}
          </p>

          {(currentProblem.exampleInput || currentProblem.exampleOutput) && (
            <div style={{ backgroundColor: 'rgba(0,0,0,0.3)', padding: '1rem', borderRadius: 'var(--radius-sm)', marginBottom: '1rem' }}>
              {currentProblem.exampleInput && (
                <>
                  <h5 style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', textTransform: 'uppercase', marginBottom: '0.5rem' }}>Example Input</h5>
                  <code style={{ color: 'var(--success)', display: 'block', wordBreak: 'break-all' }}>{currentProblem.exampleInput}</code>
                </>
              )}
              {currentProblem.exampleOutput && (
                <>
                  <h5 style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', textTransform: 'uppercase', margin: '0.75rem 0 0.5rem 0' }}>Example Output</h5>
                  <code style={{ color: 'var(--success)', display: 'block', wordBreak: 'break-all' }}>{currentProblem.exampleOutput}</code>
                </>
              )}
            </div>
          )}
        </div>

        {role === 'interviewer' && (
          <div style={{ padding: '1.5rem', borderTop: '1px solid var(--border-light)', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <h4 style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginBottom: '0.25rem' }}>Interviewer Controls</h4>
            <button className="btn-secondary" style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }} onClick={handleToggleLock}>
              <Lock size={16} /> {isLocked ? 'Unlock Editor' : 'Lock Editor'}
            </button>
            {!secureMode ? (
              <button
                className="btn-primary"
                style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}
                onClick={() => setShowSettings(true)}
              >
                <Shield size={16} /> Enable Secure Mode
              </button>
            ) : (
              <button
                className="btn-secondary"
                style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', borderColor: 'rgba(99,102,241,0.4)', color: 'var(--accent-primary)' }}
                onClick={() => setShowDashboard(true)}
              >
                <Activity size={16} /> Security Dashboard
              </button>
            )}
          </div>
        )}
      </div>

      {/* ── Main Workspace ── */}
      <div className="main-content" style={{ display: 'flex', flexDirection: 'column' }}>
        <nav style={{ padding: '0.75rem 1.5rem', borderBottom: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-surface)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <select
              className="input-field"
              style={{ width: 'auto', padding: '0.5rem', cursor: 'pointer' }}
              value={languageId}
              onChange={(e) => setLanguageId(Number(e.target.value))}
              disabled={isLocked}
            >
              {Object.entries(LANGUAGES).map(([id, lang]) => (
                <option key={id} value={id}>{lang.name}</option>
              ))}
            </select>
            {isLocked && (
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--error)', fontSize: '0.875rem' }}>
                <Lock size={14} /> Read Only
              </span>
            )}
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
            {/* Security status badge */}
            <SecurityStatus
              enabled={secureMode}
              isFullscreen={browser.isFullscreen}
              isFocused={browser.isFocused}
              violationScore={security.violationScore}
              isLocked={security.isLocked}
              isConnected={security.isConnected}
              settings={security.settings}
            />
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
              title="Toggle Live Video & Audio Call"
            >
              <Video size={16} /> {isCallActive ? 'Call Active' : 'Start Call'}
            </button>
            <button className="btn-secondary" onClick={() => setIsHistoryOpen(true)} style={{ padding: '0.5rem 1rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <History size={16} /> View History
            </button>
            <button className="btn-secondary" onClick={handleRunCode} disabled={isExecuting || isLocked} style={{ padding: '0.5rem 1rem' }}>
              <Play size={16} style={{ marginRight: '0.5rem' }} /> Test Run
            </button>
            {role === 'candidate' && (
              <button
                className="btn-primary"
                onClick={handleSubmitInterview}
                disabled={isLocked}
                style={{ padding: '0.5rem 1.25rem', background: 'linear-gradient(135deg,var(--success),#059669)' }}
              >
                <CheckCircle size={16} style={{ marginRight: '0.5rem' }} /> Submit Interview
              </button>
            )}
          </div>
        </nav>

        <div style={{ flex: 1, backgroundColor: 'var(--bg-base)', position: 'relative' }}>
          {isLocked && !evaluationReport && !isEvaluating && (
            <div style={{ position: 'absolute', inset: 0, zIndex: 10, cursor: 'not-allowed', backgroundColor: 'rgba(0,0,0,0.2)' }} />
          )}
          <CodeEditor ref={editorRef} roomId={roomId} username={`${username} (${role})`} language={LANGUAGES[languageId].value} />
        </div>

        <OutputTerminal output={output} error={error} loading={isExecuting} stdin={stdin} setStdin={setStdin} />
      </div>

      {/* ── Right Sidebar - Chat ── */}
      <div style={{ width: '300px', flexShrink: 0 }}>
        <ChatPanel roomId={roomId} username={username} />
      </div>

      {/* ── Live Video & Audio Call Panel ── */}
      {isCallActive && (
        <LiveKitVideoPanel
          roomId={roomId}
          username={username}
          role={role || 'candidate'}
          onClose={() => setIsCallActive(false)}
        />
      )}

      {/* ── AI Evaluation Overlay ── */}
      {(isEvaluating || evaluationReport) && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(10,10,14,0.9)', backdropFilter: 'blur(10px)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="glass-panel animate-fade-in" style={{ padding: '3rem', width: '90%', maxWidth: '700px', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
              <Zap size={48} color="var(--accent-secondary)" style={{ margin: '0 auto 1rem auto' }} />
              <h2 className="gradient-text" style={{ fontSize: '2.5rem' }}>AI Technical Evaluation</h2>
              <p style={{ color: 'var(--text-secondary)' }}>Powered by Gemini 1.5</p>
            </div>
            {isEvaluating ? (
              <div style={{ textAlign: 'center', padding: '2rem' }}>
                <div className="glow-animation" style={{ color: 'var(--accent-primary)', fontSize: '1.25rem', fontWeight: 600 }}>
                  Analyzing Logic and Complexity...
                </div>
              </div>
            ) : evaluationReport && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: 'var(--bg-elevated)', padding: '1.5rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)' }}>
                  <h3 style={{ fontSize: '1.5rem' }}>Overall Score</h3>
                  <div style={{ fontSize: '2.5rem', fontWeight: 800, color: evaluationReport.score >= 7 ? 'var(--success)' : evaluationReport.score >= 4 ? 'var(--warning)' : 'var(--error)' }}>
                    {evaluationReport.score} <span style={{ fontSize: '1.25rem', color: 'var(--text-tertiary)' }}>/ 10</span>
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="glass-panel" style={{ padding: '1.25rem' }}>
                    <h4 style={{ color: 'var(--text-secondary)', marginBottom: '0.5rem', fontSize: '0.875rem' }}>Time Complexity</h4>
                    <p style={{ fontWeight: 600, fontSize: '1.125rem' }}>{evaluationReport.timeComplexity}</p>
                  </div>
                  <div className="glass-panel" style={{ padding: '1.25rem' }}>
                    <h4 style={{ color: 'var(--text-secondary)', marginBottom: '0.5rem', fontSize: '0.875rem' }}>Space Complexity</h4>
                    <p style={{ fontWeight: 600, fontSize: '1.125rem' }}>{evaluationReport.spaceComplexity}</p>
                  </div>
                </div>
                <div className="glass-panel" style={{ padding: '1.25rem' }}>
                  <h4 style={{ color: 'var(--text-secondary)', marginBottom: '0.5rem', fontSize: '0.875rem' }}>Correctness</h4>
                  <p style={{ lineHeight: '1.6' }}>{evaluationReport.correctness}</p>
                </div>
                <div className="glass-panel" style={{ padding: '1.25rem' }}>
                  <h4 style={{ color: 'var(--text-secondary)', marginBottom: '0.5rem', fontSize: '0.875rem' }}>Readability & Code Quality</h4>
                  <p style={{ lineHeight: '1.6' }}>{evaluationReport.readability}</p>
                </div>
                <div className="glass-panel" style={{ padding: '1.25rem', borderLeft: '4px solid var(--accent-primary)' }}>
                  <h4 style={{ color: 'var(--text-secondary)', marginBottom: '0.5rem', fontSize: '0.875rem' }}>Actionable Feedback</h4>
                  <p style={{ lineHeight: '1.6' }}>{evaluationReport.feedback}</p>
                </div>
                <button className="btn-secondary" onClick={() => setEvaluationReport(null)} style={{ marginTop: '1rem', width: '100%', justifyContent: 'center' }}>
                  Close Report
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      <HistoryModal isOpen={isHistoryOpen} onClose={() => setIsHistoryOpen(false)} roomId={roomId} onRestore={handleRestoreCode} />

      <EditQuestionModal
        isOpen={isEditQuestionOpen}
        onClose={() => setIsEditQuestionOpen(false)}
        currentProblem={currentProblem}
        onSave={handleSaveQuestion}
      />
    </div>
  );
}
