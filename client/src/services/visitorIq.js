const SESSION_ID_KEY = 'visitoriq_ephemeral_session';
const RETURNING_FLAG_KEY = 'visitoriq_prior_visit';

function getApiBase() {
  const configured = import.meta.env?.VITE_VISITORIQ_API_URL;
  if (typeof configured === 'string' && configured.trim()) {
    return configured.trim().replace(/\/+$/, '');
  }
  return '/api/visitoriq';
}

export function detectDeviceCategory(userAgent = '', viewportWidth = 1024) {
  const ua = String(userAgent).toLowerCase();
  if (/ipad|tablet|playbook|silk|(android(?!.*mobile))/i.test(ua)) {
    return 'tablet';
  }
  if (/mobi|iphone|ipod|android.*mobile|windows phone|blackberry/i.test(ua)) {
    return 'mobile';
  }
  if (viewportWidth > 0 && viewportWidth <= 640) return 'mobile';
  if (viewportWidth > 640 && viewportWidth <= 1024) return 'tablet';
  return 'desktop';
}

export function detectBrowserFamily(userAgent = '') {
  const ua = String(userAgent);
  if (/Edg\//i.test(ua)) return 'Edge';
  if (/OPR\//i.test(ua)) return 'Opera';
  if (/Firefox\//i.test(ua) || /FxiOS\//i.test(ua)) return 'Firefox';
  if (/CriOS\//i.test(ua) || /Chrome\//i.test(ua)) return 'Chrome';
  if (/Safari\//i.test(ua)) return 'Safari';
  return 'Other';
}

export function detectOsFamily(userAgent = '') {
  const ua = String(userAgent);
  if (/iPhone|iPad|iPod/i.test(ua)) return 'iOS';
  if (/Android/i.test(ua)) return 'Android';
  if (/Mac OS X|Macintosh/i.test(ua)) return 'macOS';
  if (/Windows/i.test(ua)) return 'Windows';
  if (/Linux/i.test(ua)) return 'Linux';
  return 'Other';
}

export function extractReferrerSource(referrer = '', currentHost = '') {
  if (!referrer || typeof referrer !== 'string') return 'Direct';
  try {
    const parsed = new URL(referrer);
    if (currentHost && parsed.hostname === currentHost) {
      return 'Direct';
    }
    return parsed.hostname || 'Direct';
  } catch {
    return 'Direct';
  }
}

function generateId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `s_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

let memorySessionId = '';
let activeUsername = '';
let sessionStartTimestamp = Date.now();
const recordedSections = new Set();

export function setActiveVisitorUsername(username) {
  activeUsername = typeof username === 'string' ? username.trim() : '';
}

export function getActiveVisitorUsername() {
  return activeUsername;
}

export function getAnonymousSessionId() {
  if (memorySessionId) return memorySessionId;
  try {
    const existing = window.sessionStorage.getItem(SESSION_ID_KEY);
    if (existing) {
      memorySessionId = existing;
      return existing;
    }
    const created = generateId();
    window.sessionStorage.setItem(SESSION_ID_KEY, created);
    memorySessionId = created;
    return created;
  } catch {
    memorySessionId = generateId();
    return memorySessionId;
  }
}

function detectReturningSessionFlag() {
  try {
    if (window.sessionStorage.getItem(SESSION_ID_KEY)) {
      return window.localStorage.getItem(RETURNING_FLAG_KEY) === 'true';
    }
    const hadPrior = window.localStorage.getItem(RETURNING_FLAG_KEY) === 'true';
    window.localStorage.setItem(RETURNING_FLAG_KEY, 'true');
    return hadPrior;
  } catch {
    return false;
  }
}

export function resetVisitorSessionTracking() {
  recordedSections.clear();
  activeUsername = '';
  memorySessionId = '';
  sessionStartTimestamp = Date.now();
  try {
    window.sessionStorage.removeItem(SESSION_ID_KEY);
  } catch {
    // Ignore storage limits
  }
}

function buildClientContext() {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return {
      deviceCategory: 'desktop',
      browserFamily: 'Other',
      osFamily: 'Other',
      screenDimensions: '0x0',
      trafficSource: 'Direct',
      isReturning: false,
    };
  }

  const ua = navigator.userAgent || '';
  const width = window.screen?.width || window.innerWidth || 0;
  const height = window.screen?.height || window.innerHeight || 0;

  return {
    deviceCategory: detectDeviceCategory(ua, window.innerWidth || width),
    browserFamily: detectBrowserFamily(ua),
    osFamily: detectOsFamily(ua),
    screenDimensions: `${width}x${height}`,
    trafficSource: extractReferrerSource(
      document.referrer,
      window.location?.hostname || ''
    ),
    isReturning: detectReturningSessionFlag(),
  };
}

export async function trackVisitorEvent(eventType, metadata = {}, options = {}) {
  if (typeof window === 'undefined') return false;
  if (window.location?.pathname?.startsWith('/admin')) return false;

  const payload = {
    sessionId: getAnonymousSessionId(),
    username: options.username ?? activeUsername,
    eventType,
    timestamp: new Date().toISOString(),
    elapsedSeconds: Math.max(
      0,
      Math.round((Date.now() - sessionStartTimestamp) / 1000)
    ),
    metadata,
    environment: buildClientContext(),
  };

  const endpoint = `${getApiBase()}/events`;
  const body = JSON.stringify(payload);

  try {
    if (options.beacon && typeof navigator.sendBeacon === 'function') {
      const blob = new Blob([body], { type: 'application/json' });
      return navigator.sendBeacon(endpoint, blob);
    }

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      keepalive: true,
    });
    return res.ok;
  } catch {
    return false;
  }
}

export function trackSectionViewOnce(sectionId) {
  if (!sectionId || recordedSections.has(sectionId)) return;
  recordedSections.add(sectionId);
  trackVisitorEvent('section_view', { section: sectionId });
}

export function trackButtonClick(buttonLabel, metadata = {}) {
  if (!buttonLabel) return;
  trackVisitorEvent('button_click', { button: buttonLabel, ...metadata });
}

export function formatLockMessage(remainingSeconds, reason = '') {
  if (typeof reason === 'string' && reason.trim()) {
    return reason.trim();
  }
  if (typeof remainingSeconds === 'number' && remainingSeconds > 0) {
    const mins = Math.floor(remainingSeconds / 60);
    const secs = remainingSeconds % 60;
    if (mins > 0) {
      return `Access is temporarily locked for ${mins}m ${secs}s.`;
    }
    return `Access is temporarily locked for ${secs}s.`;
  }
  return 'Access is currently locked.';
}

export async function fetchUserState(username, { timeoutMs = 2500 } = {}) {
  if (typeof window === 'undefined' || !username) return null;
  const controller =
    typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timerId = controller
    ? window.setTimeout(() => controller.abort(), timeoutMs)
    : null;

  try {
    const res = await fetch(
      `${getApiBase()}/user-state?username=${encodeURIComponent(username)}`,
      {
        cache: 'no-store',
        signal: controller?.signal,
      }
    );
    if (!res.ok) return null;
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    if (timerId !== null) {
      window.clearTimeout(timerId);
    }
  }
}
