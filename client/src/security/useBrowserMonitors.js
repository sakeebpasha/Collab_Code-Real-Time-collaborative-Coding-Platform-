/**
 * useBrowserMonitors.js
 *
 * All browser-event monitors bundled into one hook:
 *  - Tab switch (Page Visibility API)
 *  - Window blur/focus
 *  - Fullscreen enforcement
 *  - Clipboard (copy/paste/cut)
 *  - Keyboard shortcuts
 *  - DevTools heuristics
 *  - Right-click protection
 *  - Page navigation / reload
 *  - Idle detection
 */
import { useEffect, useRef, useState, useCallback } from 'react';

export function useBrowserMonitors({ settings, reportEvent, sendStatusPing, enabled }) {
  const [isFullscreen, setIsFullscreen] = useState(!!document.fullscreenElement);
  const [isFocused, setIsFocused]       = useState(true);
  const [idleStatus, setIdleStatus]     = useState('ACTIVE'); // 'ACTIVE' | 'IDLE_WARNING' | 'IDLE'
  const lastActivityRef = useRef(Date.now());
  const idleTimerRef    = useRef(null);

  // Helpers
  const report = useCallback((type, meta = {}) => {
    if (enabled) reportEvent(type, meta);
  }, [enabled, reportEvent]);

  const pingStatus = useCallback(() => {
    sendStatusPing?.(isFullscreen, isFocused);
  }, [sendStatusPing, isFullscreen, isFocused]);

  // ── 1. Tab Switch / Page Visibility ─────────────────────────────────────────
  useEffect(() => {
    if (!enabled || !settings?.tabMonitoring) return;
    const handler = () => {
      if (document.hidden) {
        report('TAB_SWITCH', { timestamp: new Date().toISOString() });
      }
    };
    document.addEventListener('visibilitychange', handler);
    return () => document.removeEventListener('visibilitychange', handler);
  }, [enabled, settings?.tabMonitoring, report]);

  // ── 2. Window Blur / Focus ───────────────────────────────────────────────────
  useEffect(() => {
    if (!enabled || !settings?.focusMonitoring) return;
    let blurTime = null;

    const onBlur = () => {
      blurTime = Date.now();
      setIsFocused(false);
      report('WINDOW_BLUR', { timestamp: new Date().toISOString() });
    };
    const onFocus = () => {
      const duration = blurTime ? Math.round((Date.now() - blurTime) / 1000) : 0;
      setIsFocused(true);
      report('WINDOW_FOCUS_RETURN', { durationAwaySeconds: duration });
      blurTime = null;
    };
    window.addEventListener('blur', onBlur);
    window.addEventListener('focus', onFocus);
    return () => {
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('focus', onFocus);
    };
  }, [enabled, settings?.focusMonitoring, report]);

  // ── 3. Fullscreen ────────────────────────────────────────────────────────────
  const requestFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    }
  }, []);

  const exitFullscreen = useCallback(() => {
    if (document.fullscreenElement) document.exitFullscreen?.();
  }, []);

  useEffect(() => {
    const handler = () => {
      const inFS = !!document.fullscreenElement;
      setIsFullscreen(inFS);
      if (!inFS && enabled) {
        report('FULLSCREEN_EXIT');
      } else if (inFS && enabled) {
        report('FULLSCREEN_ENTER');
      }
      pingStatus();
    };
    document.addEventListener('fullscreenchange', handler);
    return () => document.removeEventListener('fullscreenchange', handler);
  }, [enabled, report, pingStatus]);

  // ── 4. Clipboard Monitoring ──────────────────────────────────────────────────
  useEffect(() => {
    if (!enabled) return;
    const policy = settings?.clipboardPolicy || 'WARN';

    const onCopy = (e) => {
      report('CODE_COPY');
      // Never block copy – only log
    };
    const onCut = (e) => {
      report('CODE_CUT');
    };
    const onPaste = (e) => {
      report('CODE_PASTE');
      if (policy === 'BLOCK') {
        e.preventDefault();
      }
    };

    document.addEventListener('copy', onCopy);
    document.addEventListener('cut', onCut);
    document.addEventListener('paste', onPaste);
    return () => {
      document.removeEventListener('copy', onCopy);
      document.removeEventListener('cut', onCut);
      document.removeEventListener('paste', onPaste);
    };
  }, [enabled, settings?.clipboardPolicy, report]);

  // ── 5. Keyboard Shortcut Monitoring ─────────────────────────────────────────
  useEffect(() => {
    if (!enabled || !settings?.shortcutMonitoring) return;

    const SUSPICIOUS = new Set([
      'F12',
      'I', 'J', 'U', 'S'  // Ctrl+Shift+I/J/C, Ctrl+U, Ctrl+S
    ]);

    const onKeydown = (e) => {
      const isDevTools =
        e.key === 'F12' ||
        (e.ctrlKey && e.shiftKey && ['I','J','C'].includes(e.key.toUpperCase())) ||
        (e.ctrlKey && e.key.toUpperCase() === 'U');

      const isCtrlC = e.ctrlKey && e.key.toUpperCase() === 'C';
      const isCtrlV = e.ctrlKey && e.key.toUpperCase() === 'V';
      const isCtrlX = e.ctrlKey && e.key.toUpperCase() === 'X';

      if (isDevTools) {
        report('DEVTOOLS_SUSPECTED', { key: e.key, combo: `Ctrl+${e.shiftKey?'Shift+':''}${e.key}` });
      } else if (isCtrlC) {
        report('SHORTCUT_ATTEMPT', { shortcut: 'Ctrl+C' });
      } else if (isCtrlV) {
        report('SHORTCUT_ATTEMPT', { shortcut: 'Ctrl+V' });
        if (settings?.clipboardPolicy === 'BLOCK') e.preventDefault();
      } else if (isCtrlX) {
        report('SHORTCUT_ATTEMPT', { shortcut: 'Ctrl+X' });
      }
    };

    window.addEventListener('keydown', onKeydown);
    return () => window.removeEventListener('keydown', onKeydown);
  }, [enabled, settings?.shortcutMonitoring, settings?.clipboardPolicy, report]);

  // ── 6. DevTools Heuristics ───────────────────────────────────────────────────
  useEffect(() => {
    if (!enabled) return;
    // Window dimension heuristic: devtools open if inner vs outer differ significantly
    let devtoolsOpen = false;
    const check = () => {
      const threshold = 160;
      const widthGap  = window.outerWidth  - window.innerWidth  > threshold;
      const heightGap = window.outerHeight - window.innerHeight > threshold;
      if ((widthGap || heightGap) && !devtoolsOpen) {
        devtoolsOpen = true;
        report('DEVTOOLS_SUSPECTED', { method: 'dimension_heuristic' });
      } else if (!widthGap && !heightGap) {
        devtoolsOpen = false;
      }
    };
    const interval = setInterval(check, 3000);
    return () => clearInterval(interval);
  }, [enabled, report]);

  // ── 7. Right-click Protection ────────────────────────────────────────────────
  useEffect(() => {
    if (!enabled || !settings?.rightClickProtection) return;
    const handler = (e) => {
      report('CONTEXT_MENU_ATTEMPT');
      e.preventDefault();
    };
    document.addEventListener('contextmenu', handler);
    return () => document.removeEventListener('contextmenu', handler);
  }, [enabled, settings?.rightClickProtection, report]);

  // ── 8. Page Navigation / Reload ──────────────────────────────────────────────
  useEffect(() => {
    if (!enabled || !settings?.navMonitoring) return;
    const handler = (e) => {
      report('NAVIGATION_ATTEMPT');
      e.preventDefault();
      e.returnValue = '⚠️ Leaving will end your secure interview session.';
      return e.returnValue;
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [enabled, settings?.navMonitoring, report]);

  // ── 9. Idle Detection ────────────────────────────────────────────────────────
  useEffect(() => {
    if (!enabled || !settings?.idleDetection) return;
    const TIMEOUT_MS   = (settings?.idleTimeoutMinutes || 5) * 60 * 1000;
    const WARNING_MS   = TIMEOUT_MS - 60 * 1000; // 1 min before

    const resetActivity = () => {
      lastActivityRef.current = Date.now();
      if (idleStatus !== 'ACTIVE') setIdleStatus('ACTIVE');
    };

    const tick = () => {
      const elapsed = Date.now() - lastActivityRef.current;
      if (elapsed >= TIMEOUT_MS) {
        if (idleStatus !== 'IDLE') {
          setIdleStatus('IDLE');
          report('IDLE_DETECTED', { elapsed: Math.round(elapsed / 1000) });
        }
      } else if (elapsed >= WARNING_MS) {
        if (idleStatus === 'ACTIVE') {
          setIdleStatus('IDLE_WARNING');
          report('IDLE_WARNING', { elapsed: Math.round(elapsed / 1000) });
        }
      }
    };

    const events = ['mousemove','mousedown','keydown','touchstart','scroll'];
    events.forEach(e => window.addEventListener(e, resetActivity, { passive: true }));
    idleTimerRef.current = setInterval(tick, 10000);

    return () => {
      events.forEach(e => window.removeEventListener(e, resetActivity));
      clearInterval(idleTimerRef.current);
    };
  }, [enabled, settings?.idleDetection, settings?.idleTimeoutMinutes, report, idleStatus]);

  // ── Status ping every 30 s ───────────────────────────────────────────────────
  useEffect(() => {
    if (!enabled) return;
    const interval = setInterval(pingStatus, 30000);
    return () => clearInterval(interval);
  }, [enabled, pingStatus]);

  return { isFullscreen, isFocused, idleStatus, requestFullscreen, exitFullscreen };
}
