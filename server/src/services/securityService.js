// In-memory security store (used when MongoDB is offline)
// Keys: interviewId -> { session, events, locked }
const memSessions = {};
const memEvents = [];

// ── Severity weights ──────────────────────────────────────────────────────────
const SEVERITY_WEIGHTS = {
  INFO: 0, LOW: 1, MEDIUM: 2, HIGH: 4, CRITICAL: 8
};

const EVENT_SEVERITY = {
  TAB_SWITCH:          'MEDIUM',
  WINDOW_BLUR:         'LOW',
  WINDOW_FOCUS_RETURN: 'INFO',
  FULLSCREEN_EXIT:     'MEDIUM',
  FULLSCREEN_ENTER:    'INFO',
  CODE_COPY:           'LOW',
  CODE_PASTE:          'MEDIUM',
  CODE_CUT:            'LOW',
  SHORTCUT_ATTEMPT:    'LOW',
  DEVTOOLS_SUSPECTED:  'HIGH',
  CONTEXT_MENU_ATTEMPT:'LOW',
  PAGE_RELOAD:         'MEDIUM',
  NAVIGATION_ATTEMPT:  'MEDIUM',
  SESSION_RECONNECT:   'INFO',
  NETWORK_DISCONNECT:  'INFO',
  IDLE_WARNING:        'INFO',
  IDLE_DETECTED:       'LOW',
  SESSION_LOCKED:      'HIGH',
  SESSION_UNLOCKED:    'INFO',
  EXECUTION_BLOCKED:   'MEDIUM',
  DUPLICATE_SESSION:   'HIGH',
};

/**
 * Classify severity for a given event type.
 */
function classifySeverity(eventType) {
  return EVENT_SEVERITY[eventType] || 'INFO';
}

/**
 * Calculate violation point delta from severity.
 */
function severityPoints(severity) {
  return SEVERITY_WEIGHTS[severity] || 0;
}

/**
 * Build a minimal session object for in-memory mode.
 */
function buildMemSession(data) {
  return {
    interviewId:  data.interviewId,
    roomId:       data.roomId,
    userId:       data.userId || data.participantId || 'anon',
    username:     data.username || 'Anonymous',
    role:         data.role || 'candidate',
    sessionId:    data.sessionId,
    status:       'ACTIVE',
    violationScore: 0,
    isLocked:     false,
    lastSeen:     new Date(),
    createdAt:    new Date(),
    securitySettings: data.securitySettings || getDefaultSettings()
  };
}

function getDefaultSettings() {
  return {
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
}

module.exports = {
  classifySeverity,
  severityPoints,
  buildMemSession,
  getDefaultSettings,
  memSessions,
  memEvents,
  SEVERITY_WEIGHTS,
  EVENT_SEVERITY
};
