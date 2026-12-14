/**
 * useSecurityMonitor.js
 *
 * Central hub that coordinates all individual monitors.
 * Provides:
 *  - reportEvent(eventType, meta) → sends to server + emits socket
 *  - security state (violation score, lock state, settings)
 *  - exposes all sub-monitor hooks
 */
import { useState, useEffect, useCallback, useRef } from 'react';
import io from 'socket.io-client';
import axios from 'axios';
import { BACKEND_URL } from '../config';

const API = BACKEND_URL;

export function useSecurityMonitor({ interviewId, username, role, enabled }) {
  const [sessionId, setSessionId]     = useState(null);
  const [settings, setSettings]       = useState(null);
  const [events, setEvents]           = useState([]);
  const [violationScore, setViolationScore] = useState(0);
  const [isLocked, setIsLocked]       = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [liveParticipants, setLiveParticipants] = useState({});

  const socketRef  = useRef(null);
  const sessionRef = useRef(null);

  // ── Start session ────────────────────────────────────────────────────────────
  const startSession = useCallback(async (securitySettings) => {
    if (!enabled || !interviewId) return null;
    try {
      const res = await axios.post(`${API}/api/security/session/start`, {
        interviewId,
        roomId: interviewId,
        username,
        role,
        securitySettings
      });
      const { sessionId: sid, settings: srv } = res.data;
      setSessionId(sid);
      setSettings(srv);
      sessionRef.current = sid;
      return sid;
    } catch (e) {
      console.warn('[Security] Could not start session:', e.message);
      // Fallback local session id
      const fallback = `local-${Date.now()}`;
      setSessionId(fallback);
      sessionRef.current = fallback;
      return fallback;
    }
  }, [enabled, interviewId, username, role]);

  // ── Connect socket ───────────────────────────────────────────────────────────
  useEffect(() => {
    if (!enabled || !sessionId || !interviewId) return;

    const socket = io(API);
    socketRef.current = socket;

    socket.on('connect', () => {
      setIsConnected(true);
      socket.emit('security:join', { sessionId, interviewId, role, username });
    });

    socket.on('disconnect', () => setIsConnected(false));

    // Real-time events forwarded by server
    socket.on('security:event', (evt) => {
      setEvents(prev => [evt, ...prev].slice(0, 200));
      if (role === 'candidate') {
        // Update our own score if server returns our event
        if (evt.sessionId === sessionId) {
          setViolationScore(prev => prev + (evt.violationPoints || 0));
        }
      }
    });

    socket.on('security:session_locked', ({ sessionId: sid }) => {
      if (sid === sessionId) setIsLocked(true);
    });

    socket.on('security:session_unlocked', ({ sessionId: sid }) => {
      if (sid === sessionId) { setIsLocked(false); setViolationScore(0); }
    });

    socket.on('security:settings_updated', ({ settings: s }) => setSettings(s));

    socket.on('security:participant_status', (data) => {
      setLiveParticipants(prev => ({ ...prev, [data.sessionId]: data }));
    });

    socket.on('security:duplicate_session', () => {
      alert('🔐 Your session was taken over by another browser window. Please rejoin.');
      window.location.href = '/';
    });

    return () => {
      socket.off('security:event');
      socket.off('security:session_locked');
      socket.off('security:session_unlocked');
      socket.off('security:settings_updated');
      socket.off('security:participant_status');
      socket.off('security:duplicate_session');
      socket.disconnect();
    };
  }, [enabled, sessionId, interviewId, role, username]);

  // ── Report event ─────────────────────────────────────────────────────────────
  const reportEvent = useCallback((eventType, extraMeta = {}) => {
    if (!enabled || !sessionRef.current) return;

    // Emit via socket for real-time dashboard
    if (socketRef.current?.connected) {
      socketRef.current.emit('security:report_event', { eventType, extraMeta });
    } else {
      // Fallback: HTTP
      axios.post(`${API}/api/security/event`, {
        interviewId,
        roomId: interviewId,
        participantId: username,
        sessionId: sessionRef.current,
        eventType,
        metadata: extraMeta
      }).catch(() => {});
    }
  }, [enabled, interviewId, username]);

  // ── Status ping (fullscreen/focus state) ─────────────────────────────────────
  const sendStatusPing = useCallback((fullscreen, focused) => {
    if (!enabled || !socketRef.current?.connected || !sessionRef.current) return;
    socketRef.current.emit('security:status_ping', {
      interviewId, sessionId: sessionRef.current, fullscreen, focused
    });
  }, [enabled, interviewId]);

  // ── Interviewer unlock ───────────────────────────────────────────────────────
  const unlockSession = useCallback((targetSessionId) => {
    if (!socketRef.current?.connected) return;
    socketRef.current.emit('security:unlock_session', {
      interviewId, sessionId: targetSessionId
    });
  }, [interviewId]);

  const updateSettings = useCallback((newSettings) => {
    setSettings(newSettings);
    if (socketRef.current?.connected) {
      socketRef.current.emit('security:update_settings', { interviewId, settings: newSettings });
    }
  }, [interviewId]);

  return {
    sessionId,
    settings,
    events,
    violationScore,
    isLocked,
    isConnected,
    liveParticipants,
    startSession,
    reportEvent,
    sendStatusPing,
    unlockSession,
    updateSettings,
    setIsLocked,
  };
}
