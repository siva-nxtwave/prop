import crypto from 'node:crypto';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  SESSION_COOKIE_NAME,
  createSessionToken,
  parseCookies,
  verifyAdminPassword,
  verifySessionToken,
} from './auth.mjs';
import { createVisitorStore } from './store.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3001);
const HOST = process.env.HOST || '127.0.0.1';
const DATA_PATH =
  process.env.VISITORIQ_DB_FILE ||
  path.join(__dirname, 'data', 'visitoriq.db');
const ADMIN_PASSWORD = process.env.VISITORIQ_ADMIN_PASSWORD || '';
const SESSION_SECRET =
  process.env.VISITORIQ_SESSION_SECRET ||
  crypto.randomBytes(32).toString('hex');
const DEFAULT_ALLOWED_USERS = (
  process.env.VISITORIQ_ALLOWED_USERS || 'Jinwoo,Hinata'
)
  .split(',')
  .map((u) => u.trim())
  .filter(Boolean);

const MAX_BODY_BYTES = 16 * 1024;
const loginAttempts = new Map();

function sendJson(res, status, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders,
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(Object.assign(new Error('Payload too large'), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (chunks.length === 0) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(Object.assign(new Error('Invalid JSON'), { status: 400 }));
      }
    });
    req.on('error', reject);
  });
}

function isRequestSecure(req) {
  const proto = String(req.headers['x-forwarded-proto'] || '').toLowerCase();
  if (proto === 'https') return true;
  if (process.env.VISITORIQ_COOKIE_SECURE === 'true') return true;
  return false;
}

function buildCookieHeader(value, maxAgeSeconds, req) {
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(value)}`,
    'HttpOnly',
    'SameSite=Strict',
    'Path=/api/visitoriq',
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (isRequestSecure(req)) {
    parts.push('Secure');
  }
  return parts.join('; ');
}

function getRateLimitKey(req) {
  const forwarded = String(req.headers['x-forwarded-for'] || '')
    .split(',')[0]
    .trim();
  const raw = forwarded || req.socket.remoteAddress || 'unknown';
  return crypto.createHash('sha256').update(raw).digest('hex').slice(0, 16);
}

function checkLoginRateLimit(key) {
  const now = Date.now();
  const entry = loginAttempts.get(key);
  if (!entry || now > entry.resetAt) {
    return true;
  }
  return entry.count < 10;
}

function recordFailedLogin(key) {
  const now = Date.now();
  const windowMs = 15 * 60 * 1000;
  const entry = loginAttempts.get(key);
  if (!entry || now > entry.resetAt) {
    loginAttempts.set(key, { count: 1, resetAt: now + windowMs });
  } else {
    entry.count += 1;
  }
}

function formatCsv(events) {
  const escape = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
  const headers = [
    'id',
    'username',
    'timestampUtc',
    'eventType',
    'sessionId',
    'elapsedSeconds',
    'country',
    'city',
    'deviceCategory',
    'browserFamily',
    'osFamily',
    'screenDimensions',
    'trafficSource',
    'metadata',
  ];
  const rows = events.map((e) =>
    [
      e.id,
      e.username,
      e.timestamp,
      e.eventType,
      e.sessionId,
      e.elapsedSeconds,
      e.country,
      e.city,
      e.environment?.deviceCategory,
      e.environment?.browserFamily,
      e.environment?.osFamily,
      e.environment?.screenDimensions,
      e.environment?.trafficSource,
      JSON.stringify(e.metadata || {}),
    ]
      .map(escape)
      .join(',')
  );
  return [headers.join(','), ...rows].join('\n');
}

export function createVisitorIqHandler({
  customStore,
  adminPassword = ADMIN_PASSWORD,
  sessionSecret = SESSION_SECRET,
  allowedUsers = DEFAULT_ALLOWED_USERS,
} = {}) {
  const activeStore = customStore || createVisitorStore(DATA_PATH);

  return async (req, res) => {
    const reqUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const pathname = reqUrl.pathname.replace(/\/+$/, '') || '/';
    const method = (req.method || 'GET').toUpperCase();

    if (method === 'GET' && pathname === '/api/visitoriq/health') {
      return sendJson(res, 200, { ok: true });
    }

    if (method === 'GET' && pathname === '/api/visitoriq/user-state') {
      const username = reqUrl.searchParams.get('username') || '';
      return sendJson(res, 200, {
        lock: activeStore.getUserLockStatus(username),
        messages: activeStore.getLiveMessagesForUser(username),
      });
    }

    if (method === 'POST' && pathname === '/api/visitoriq/events') {
      try {
        const body = await readJsonBody(req);
        const country =
          req.headers['cf-ipcountry'] ||
          req.headers['x-country-code'] ||
          req.headers['x-geo-country'] ||
          'Unknown';
        const city =
          req.headers['cf-ipcity'] ||
          req.headers['x-geo-city'] ||
          'Unknown';
        const result = activeStore.recordEvent(body, {
          country: String(country),
          city: String(city),
        });
        if (!result.accepted) {
          return sendJson(res, 400, { error: result.error });
        }
        return sendJson(res, 202, { ok: true });
      } catch (err) {
        return sendJson(res, err.status || 400, { error: err.message });
      }
    }

    if (method === 'POST' && pathname === '/api/visitoriq/admin/login') {
      if (!adminPassword) {
        return sendJson(res, 503, {
          error: 'VISITORIQ_ADMIN_PASSWORD is not configured on the server.',
        });
      }

      const key = getRateLimitKey(req);
      if (!checkLoginRateLimit(key)) {
        return sendJson(res, 429, {
          error: 'Too many login attempts. Please wait 15 minutes.',
        });
      }

      try {
        const body = await readJsonBody(req);
        if (!verifyAdminPassword(body?.password, adminPassword)) {
          recordFailedLogin(key);
          return sendJson(res, 401, { error: 'Invalid password.' });
        }
        loginAttempts.delete(key);
        const token = createSessionToken(sessionSecret);
        return sendJson(
          res,
          200,
          { authenticated: true },
          { 'Set-Cookie': buildCookieHeader(token, 60 * 60 * 12, req) }
        );
      } catch (err) {
        return sendJson(res, err.status || 400, { error: err.message });
      }
    }

    if (method === 'POST' && pathname === '/api/visitoriq/admin/logout') {
      return sendJson(
        res,
        200,
        { authenticated: false },
        { 'Set-Cookie': buildCookieHeader('', 0, req) }
      );
    }

    if (method === 'GET' && pathname === '/api/visitoriq/admin/me') {
      const cookies = parseCookies(req.headers.cookie || '');
      const authenticated = verifySessionToken(
        cookies[SESSION_COOKIE_NAME],
        sessionSecret
      );
      if (!authenticated) {
        return sendJson(res, 401, { authenticated: false });
      }
      return sendJson(res, 200, { authenticated: true });
    }

    if (pathname.startsWith('/api/visitoriq/admin/')) {
      const cookies = parseCookies(req.headers.cookie || '');
      const authenticated = verifySessionToken(
        cookies[SESSION_COOKIE_NAME],
        sessionSecret
      );
      if (!authenticated) {
        return sendJson(res, 401, { error: 'Authentication required.' });
      }

      const filters = {
        from: reqUrl.searchParams.get('from') || '',
        to: reqUrl.searchParams.get('to') || '',
        eventType: reqUrl.searchParams.get('eventType') || 'all',
        username: reqUrl.searchParams.get('username') || '',
      };

      if (method === 'GET' && pathname === '/api/visitoriq/admin/users') {
        const queryUsers = (reqUrl.searchParams.get('users') || '')
          .split(',')
          .map((u) => u.trim())
          .filter(Boolean);
        const mergedUsers = queryUsers.length > 0 ? queryUsers : allowedUsers;
        return sendJson(res, 200, {
          users: activeStore.getUsersList(mergedUsers),
        });
      }

      if (method === 'POST' && pathname.startsWith('/api/visitoriq/admin/users/')) {
        const rest = pathname.slice('/api/visitoriq/admin/users/'.length);
        if (rest.endsWith('/lock')) {
          const targetUser = decodeURIComponent(rest.slice(0, -'/lock'.length));
          try {
            const body = await readJsonBody(req);
            const result = activeStore.setUserLock(targetUser, body || {});
            if (!result.ok) {
              return sendJson(res, 400, { error: result.error });
            }
            return sendJson(res, 200, result);
          } catch (err) {
            return sendJson(res, err.status || 400, { error: err.message });
          }
        }
        if (rest.endsWith('/unlock')) {
          const targetUser = decodeURIComponent(rest.slice(0, -'/unlock'.length));
          const result = activeStore.unlockUser(targetUser);
          if (!result.ok) {
            return sendJson(res, 400, { error: result.error });
          }
          return sendJson(res, 200, result);
        }
      }

      if (method === 'GET' && pathname.startsWith('/api/visitoriq/admin/users/')) {
        const targetUser = decodeURIComponent(
          pathname.slice('/api/visitoriq/admin/users/'.length)
        );
        return sendJson(res, 200, activeStore.getUserDetails(targetUser, filters));
      }

      if (method === 'GET' && pathname === '/api/visitoriq/admin/messages') {
        return sendJson(res, 200, {
          messages: activeStore.listLiveMessages(),
        });
      }

      if (method === 'POST' && pathname === '/api/visitoriq/admin/messages') {
        try {
          const body = await readJsonBody(req);
          const result = activeStore.sendLiveMessage(body || {});
          if (!result.ok) {
            return sendJson(res, 400, { error: result.error });
          }
          return sendJson(res, 201, result);
        } catch (err) {
          return sendJson(res, err.status || 400, { error: err.message });
        }
      }

      if (method === 'DELETE' && pathname.startsWith('/api/visitoriq/admin/messages/')) {
        const messageId = decodeURIComponent(
          pathname.slice('/api/visitoriq/admin/messages/'.length)
        );
        return sendJson(res, 200, activeStore.deleteLiveMessage(messageId));
      }

      if (method === 'GET' && pathname === '/api/visitoriq/admin/overview') {
        return sendJson(res, 200, activeStore.getOverview(filters));
      }

      if (method === 'GET' && pathname === '/api/visitoriq/admin/events') {
        return sendJson(res, 200, {
          events: activeStore.filterEvents(filters),
        });
      }

      if (method === 'DELETE' && pathname === '/api/visitoriq/admin/events') {
        return sendJson(res, 200, activeStore.purgeAllEvents());
      }

      if (method === 'GET' && pathname === '/api/visitoriq/admin/export') {
        const format = (reqUrl.searchParams.get('format') || 'json').toLowerCase();
        const events = activeStore.filterEvents(filters);
        if (format === 'csv') {
          res.writeHead(200, {
            'Content-Type': 'text/csv; charset=utf-8',
            'Content-Disposition': 'attachment; filename="visitoriq-export.csv"',
            'Cache-Control': 'no-store',
          });
          res.end(formatCsv(events));
          return;
        }
        res.writeHead(200, {
          'Content-Type': 'application/json; charset=utf-8',
          'Content-Disposition': 'attachment; filename="visitoriq-export.json"',
          'Cache-Control': 'no-store',
        });
        res.end(JSON.stringify({ exportedAt: new Date().toISOString(), events }, null, 2));
        return;
      }

      if (method === 'GET' && pathname === '/api/visitoriq/admin/settings') {
        return sendJson(res, 200, activeStore.getSettings());
      }

      if (method === 'PATCH' && pathname === '/api/visitoriq/admin/settings') {
        try {
          const body = await readJsonBody(req);
          return sendJson(res, 200, activeStore.updateSettings(body || {}));
        } catch (err) {
          return sendJson(res, err.status || 400, { error: err.message });
        }
      }
    }

    return sendJson(res, 404, { error: 'Not found' });
  };
}

export function createVisitorIqServer(options = {}) {
  return http.createServer(createVisitorIqHandler(options));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const server = createVisitorIqServer();
  server.listen(PORT, HOST, () => {
    console.log(`VisitorIQ SQLite server listening on http://${HOST}:${PORT}`);
  });
}
