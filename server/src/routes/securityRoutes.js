const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');
const SecurityEvent   = require('../models/SecurityEvent');
const InterviewSession = require('../models/InterviewSession');
const {
  classifySeverity, severityPoints,
  buildMemSession, getDefaultSettings,
  memSessions, memEvents
} = require('../services/securityService');

const isDbUp = () => mongoose.connection.readyState === 1;

// ─── Helper: get session (DB or mem) ─────────────────────────────────────────
async function getSession(sessionId, interviewId) {
  if (isDbUp()) {
    return InterviewSession.findOne({ sessionId, interviewId });
  }
  const key = interviewId;
  const list = memSessions[key] || [];
  return list.find(s => s.sessionId === sessionId) || null;
}

async function saveSession(session) {
  if (isDbUp()) {
    if (session.save) return session.save();
    return InterviewSession.findOneAndUpdate(
      { sessionId: session.sessionId },
      session, { upsert: true, new: true }
    );
  }
  const key = session.interviewId;
  if (!memSessions[key]) memSessions[key] = [];
  const idx = memSessions[key].findIndex(s => s.sessionId === session.sessionId);
  if (idx >= 0) memSessions[key][idx] = session;
  else memSessions[key].push(session);
}

// ─── POST /api/security/session/start ─────────────────────────────────────────
// Called by interviewer to create a secure interview session.
router.post('/session/start', async (req, res) => {
  try {
    const { interviewId, roomId, username, role, securitySettings } = req.body;
    if (!interviewId || !roomId || !username || !role) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const sessionId = uuidv4();
    const userId = username; // simplified – ideally use JWT sub

    const settings = { ...getDefaultSettings(), ...(securitySettings || {}) };

    if (isDbUp()) {
      const session = new InterviewSession({
        interviewId, roomId, userId, username, role, sessionId,
        securitySettings: settings
      });
      await session.save();
    } else {
      const s = buildMemSession({ interviewId, roomId, userId, username, role, sessionId, securitySettings: settings });
      if (!memSessions[interviewId]) memSessions[interviewId] = [];
      memSessions[interviewId].push(s);
    }

    res.json({ sessionId, interviewId, settings });
  } catch (err) {
    console.error('Security start error:', err);
    res.status(500).json({ error: 'Could not start secure session' });
  }
});

// ─── GET /api/security/:interviewId/sessions ──────────────────────────────────
router.get('/:interviewId/sessions', async (req, res) => {
  try {
    const { interviewId } = req.params;
    if (isDbUp()) {
      const sessions = await InterviewSession.find({ interviewId }).lean();
      return res.json(sessions);
    }
    res.json(memSessions[interviewId] || []);
  } catch (err) {
    res.status(500).json({ error: 'Could not fetch sessions' });
  }
});

// ─── POST /api/security/event ─────────────────────────────────────────────────
// Participant browser reports a security event. Server classifies severity &
// updates violation score. NEVER trusts client-supplied severity/score.
router.post('/event', async (req, res) => {
  try {
    const { interviewId, roomId, participantId, sessionId, eventType, metadata } = req.body;
    if (!interviewId || !sessionId || !eventType) {
      return res.status(400).json({ error: 'Missing fields' });
    }

    // Server-side severity – do not trust client
    const severity = classifySeverity(eventType);
    const points   = severityPoints(severity);

    const eventData = {
      interviewId, roomId: roomId || interviewId,
      participantId: participantId || 'anon',
      sessionId, eventType, severity,
      timestamp: new Date(),
      metadata: metadata || {},
      source: 'CLIENT'
    };

    if (isDbUp()) {
      await SecurityEvent.create(eventData);
      // Update violation score server-side
      const session = await InterviewSession.findOne({ sessionId });
      if (session && session.securitySettings?.isSecureMode) {
        session.violationScore += points;
        session.lastSeen = new Date();
        await session.save();
      }
    } else {
      memEvents.push({ ...eventData, _id: uuidv4() });
      // update in-mem score
      const list = memSessions[interviewId] || [];
      const s = list.find(x => x.sessionId === sessionId);
      if (s) { s.violationScore += points; s.lastSeen = new Date(); }
    }

    res.json({ ok: true, severity, points });
  } catch (err) {
    console.error('Security event error:', err);
    res.status(500).json({ error: 'Could not record event' });
  }
});

// ─── GET /api/security/:interviewId/events ────────────────────────────────────
router.get('/:interviewId/events', async (req, res) => {
  try {
    const { interviewId } = req.params;
    if (isDbUp()) {
      const events = await SecurityEvent.find({ interviewId })
        .sort({ timestamp: -1 }).limit(200).lean();
      return res.json(events);
    }
    const filtered = memEvents.filter(e => e.interviewId === interviewId)
      .sort((a,b) => new Date(b.timestamp) - new Date(a.timestamp));
    res.json(filtered);
  } catch (err) {
    res.status(500).json({ error: 'Could not fetch events' });
  }
});

// ─── GET /api/security/:interviewId/summary ───────────────────────────────────
router.get('/:interviewId/summary', async (req, res) => {
  try {
    const { interviewId } = req.params;
    let sessions, events;

    if (isDbUp()) {
      sessions = await InterviewSession.find({ interviewId }).lean();
      events   = await SecurityEvent.find({ interviewId }).lean();
    } else {
      sessions = memSessions[interviewId] || [];
      events   = memEvents.filter(e => e.interviewId === interviewId);
    }

    const totalEvents = events.length;
    const bySeverity  = { INFO:0, LOW:0, MEDIUM:0, HIGH:0, CRITICAL:0 };
    events.forEach(e => { if (bySeverity[e.severity] !== undefined) bySeverity[e.severity]++; });

    res.json({ sessions, totalEvents, bySeverity });
  } catch (err) {
    res.status(500).json({ error: 'Could not fetch summary' });
  }
});

// ─── POST /api/security/:interviewId/unlock ───────────────────────────────────
router.post('/:interviewId/unlock', async (req, res) => {
  try {
    const { interviewId } = req.params;
    const { sessionId }   = req.body;
    if (!sessionId) return res.status(400).json({ error: 'sessionId required' });

    if (isDbUp()) {
      await InterviewSession.findOneAndUpdate(
        { sessionId, interviewId },
        { isLocked: false, violationScore: 0 }
      );
    } else {
      const list = memSessions[interviewId] || [];
      const s = list.find(x => x.sessionId === sessionId);
      if (s) { s.isLocked = false; s.violationScore = 0; }
    }
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Could not unlock session' });
  }
});

// ─── POST /api/security/:interviewId/lock ─────────────────────────────────────
router.post('/:interviewId/lock', async (req, res) => {
  try {
    const { interviewId } = req.params;
    const { sessionId }   = req.body;
    if (!sessionId) return res.status(400).json({ error: 'sessionId required' });

    if (isDbUp()) {
      await InterviewSession.findOneAndUpdate(
        { sessionId, interviewId },
        { isLocked: true }
      );
    } else {
      const list = memSessions[interviewId] || [];
      const s = list.find(x => x.sessionId === sessionId);
      if (s) s.isLocked = true;
    }
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Could not lock session' });
  }
});

// ─── POST /api/security/:interviewId/revoke-session ──────────────────────────
router.post('/:interviewId/revoke-session', async (req, res) => {
  try {
    const { interviewId } = req.params;
    const { sessionId }   = req.body;

    if (isDbUp()) {
      await InterviewSession.findOneAndUpdate(
        { sessionId, interviewId },
        { status: 'REVOKED', isLocked: true }
      );
    } else {
      const list = memSessions[interviewId] || [];
      const s = list.find(x => x.sessionId === sessionId);
      if (s) { s.status = 'REVOKED'; s.isLocked = true; }
    }
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Could not revoke session' });
  }
});

// ─── POST /api/security/:interviewId/resolve-event ───────────────────────────
router.post('/:interviewId/resolve-event', async (req, res) => {
  try {
    const { interviewId } = req.params;
    const { eventId, resolvedBy } = req.body;

    if (isDbUp()) {
      await SecurityEvent.findByIdAndUpdate(eventId, { resolved: true, resolvedBy });
    } else {
      const e = memEvents.find(x => x._id === eventId);
      if (e) { e.resolved = true; e.resolvedBy = resolvedBy; }
    }
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Could not resolve event' });
  }
});

module.exports = router;
