const {
  classifySeverity, severityPoints,
  buildMemSession, getDefaultSettings,
  memSessions, memEvents
} = require('../services/securityService');
const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');

const isDbUp = () => mongoose.connection.readyState === 1;

// Track which socket belongs to which session
const socketSessionMap = {}; // socketId -> { sessionId, interviewId, role }

// Track all active sessions per room for duplicate detection
const activeConnections = {}; // sessionId -> socketId

/**
 * Register all security socket event handlers on the given io instance.
 * We reuse the existing io / single namespace — just prefix events with "security:"
 */
function registerSecuritySocket(io) {
  io.on('connection', (socket) => {

    // ── JOIN SECURE SESSION ────────────────────────────────────────────────────
    socket.on('security:join', async ({ sessionId, interviewId, role, username }) => {
      if (!sessionId || !interviewId) return;

      // Duplicate session detection: same sessionId from a different socket
      if (activeConnections[sessionId] && activeConnections[sessionId] !== socket.id) {
        // Kick old socket
        const oldSocketId = activeConnections[sessionId];
        const oldSocket = io.sockets.sockets.get(oldSocketId);
        if (oldSocket) {
          oldSocket.emit('security:duplicate_session', { message: 'Another browser has taken over this session.' });
          oldSocket.disconnect(true);
        }
      }

      activeConnections[sessionId] = socket.id;
      socketSessionMap[socket.id] = { sessionId, interviewId, role, username };

      socket.join(`security:${interviewId}`);

      // Notify interviewer
      socket.to(`security:${interviewId}`).emit('security:participant_status', {
        sessionId, username, role, status: 'CONNECTED', timestamp: new Date()
      });

      // Persist heartbeat
      await _updateLastSeen(sessionId, interviewId);
    });

    // ── SECURITY EVENT from participant ────────────────────────────────────────
    socket.on('security:report_event', async (payload) => {
      const meta = socketSessionMap[socket.id];
      if (!meta) return; // unauthenticated socket

      const { interviewId, sessionId } = meta;
      const { eventType, extraMeta } = payload;

      if (!eventType) return;

      // Server classifies severity – client cannot override
      const severity = classifySeverity(eventType);
      const points   = severityPoints(severity);

      const eventDoc = {
        _id: uuidv4(),
        interviewId,
        roomId: interviewId,
        participantId: meta.username,
        sessionId,
        eventType,
        severity,
        timestamp: new Date(),
        metadata: extraMeta || {},
        source: 'SOCKET'
      };

      // Persist
      if (isDbUp()) {
        try {
          const SecurityEvent = require('../models/SecurityEvent');
          const InterviewSession = require('../models/InterviewSession');
          await SecurityEvent.create(eventDoc);

          const session = await InterviewSession.findOne({ sessionId });
          if (session && session.securitySettings?.isSecureMode) {
            session.violationScore += points;
            session.lastSeen = new Date();
            await session.save();

            // Threshold check
            const { lockThreshold } = session.securitySettings;
            if (session.violationScore >= lockThreshold && !session.isLocked) {
              session.isLocked = true;
              await session.save();

              // Notify both rooms
              io.to(`security:${interviewId}`).emit('security:session_locked', {
                sessionId, participantId: meta.username, violationScore: session.violationScore
              });
              io.to(`presence-${interviewId}`).emit('room-lock-changed', { isLocked: true });
            }
          }
        } catch(e) { /* DB might be unavailable */ }
      } else {
        // In-memory
        memEvents.push(eventDoc);
        const list = memSessions[interviewId] || [];
        const s = list.find(x => x.sessionId === sessionId);
        if (s) {
          s.violationScore += points;
          s.lastSeen = new Date();
          if (s.violationScore >= (s.securitySettings?.lockThreshold || 5) && !s.isLocked) {
            s.isLocked = true;
            io.to(`security:${interviewId}`).emit('security:session_locked', {
              sessionId, participantId: meta.username, violationScore: s.violationScore
            });
            io.to(`presence-${interviewId}`).emit('room-lock-changed', { isLocked: true });
          }
        }
      }

      // Forward to interviewer dashboard in real time
      io.to(`security:${interviewId}`).emit('security:event', {
        ...eventDoc, violationPoints: points
      });
    });

    // ── INTERVIEWER UNLOCK ─────────────────────────────────────────────────────
    socket.on('security:unlock_session', async ({ interviewId, sessionId }) => {
      const meta = socketSessionMap[socket.id];
      if (!meta || meta.role !== 'interviewer') return; // only interviewer

      if (isDbUp()) {
        try {
          const InterviewSession = require('../models/InterviewSession');
          await InterviewSession.findOneAndUpdate(
            { sessionId, interviewId },
            { isLocked: false, violationScore: 0 }
          );
        } catch(e) {}
      } else {
        const list = memSessions[interviewId] || [];
        const s = list.find(x => x.sessionId === sessionId);
        if (s) { s.isLocked = false; s.violationScore = 0; }
      }

      io.to(`security:${interviewId}`).emit('security:session_unlocked', { sessionId });
      io.to(`presence-${interviewId}`).emit('room-lock-changed', { isLocked: false });
    });

    // ── SETTINGS BROADCAST from interviewer ────────────────────────────────────
    socket.on('security:update_settings', ({ interviewId, settings }) => {
      const meta = socketSessionMap[socket.id];
      if (!meta || meta.role !== 'interviewer') return;
      io.to(`security:${interviewId}`).emit('security:settings_updated', { settings });
    });

    // ── STATUS PING from participant (fullscreen, focus state) ─────────────────
    socket.on('security:status_ping', ({ interviewId, sessionId, fullscreen, focused }) => {
      const meta = socketSessionMap[socket.id];
      if (!meta) return;
      socket.to(`security:${interviewId}`).emit('security:participant_status', {
        sessionId, username: meta.username, fullscreen, focused, timestamp: new Date()
      });
    });

    // ── DISCONNECT ─────────────────────────────────────────────────────────────
    socket.on('disconnect', () => {
      const meta = socketSessionMap[socket.id];
      if (meta) {
        const { sessionId, interviewId, username, role } = meta;
        if (activeConnections[sessionId] === socket.id) {
          delete activeConnections[sessionId];
        }
        delete socketSessionMap[socket.id];

        io.to(`security:${interviewId}`).emit('security:participant_status', {
          sessionId, username, role, status: 'DISCONNECTED', timestamp: new Date()
        });
      }
    });
  });
}

async function _updateLastSeen(sessionId, interviewId) {
  try {
    if (isDbUp()) {
      const InterviewSession = require('../models/InterviewSession');
      await InterviewSession.findOneAndUpdate({ sessionId }, { lastSeen: new Date() });
    } else {
      const list = memSessions[interviewId] || [];
      const s = list.find(x => x.sessionId === sessionId);
      if (s) s.lastSeen = new Date();
    }
  } catch(e) {}
}

module.exports = { registerSecuritySocket };
