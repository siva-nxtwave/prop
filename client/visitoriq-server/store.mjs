import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const ALLOWED_EVENT_TYPES = new Set([
  'login',
  'invalid_login',
  'page_view',
  'section_view',
  'button_click',
  'continue_click',
  'theme_select',
  'response_options_displayed',
  'response_select',
  'response_submitted',
  'contact_click',
  'session_end',
]);

function sanitizeString(value, maxLen = 80) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function formatDeviceLabel(deviceCategory = 'desktop') {
  const normalized = String(deviceCategory).toLowerCase();
  if (normalized === 'mobile') return 'Mobile';
  if (normalized === 'tablet') return 'Tablet';
  return 'PC';
}

function sanitizeMetadata(rawMetadata) {
  if (!rawMetadata || typeof rawMetadata !== 'object' || Array.isArray(rawMetadata)) {
    return {};
  }
  const cleaned = {};
  for (const [key, value] of Object.entries(rawMetadata).slice(0, 8)) {
    const cleanKey = sanitizeString(key, 32);
    if (!cleanKey) continue;
    if (typeof value === 'boolean' || typeof value === 'number') {
      cleaned[cleanKey] = value;
    } else if (typeof value === 'string') {
      cleaned[cleanKey] = sanitizeString(value, 80);
    }
  }
  return cleaned;
}

function sanitizeEnvironment(rawEnv) {
  const env = rawEnv && typeof rawEnv === 'object' ? rawEnv : {};
  return {
    deviceCategory: sanitizeString(env.deviceCategory, 20) || 'desktop',
    browserFamily: sanitizeString(env.browserFamily, 24) || 'Other',
    osFamily: sanitizeString(env.osFamily, 24) || 'Other',
    screenDimensions: sanitizeString(env.screenDimensions, 20) || '0x0',
    trafficSource: sanitizeString(env.trafficSource, 64) || 'Direct',
    isReturning: Boolean(env.isReturning),
  };
}

function getIsoWeekKey(isoTimestamp) {
  const date = new Date(isoTimestamp);
  const utc = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const dayNum = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((utc - yearStart) / 86400000 + 1) / 7);
  return `${utc.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

function countMapToSortedArray(map) {
  return Array.from(map.entries())
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count);
}

export function createVisitorStore(dbFilePath) {
  const resolvedPath = path.resolve(dbFilePath);
  fs.mkdirSync(path.dirname(resolvedPath), { recursive: true });

  const db = new DatabaseSync(resolvedPath);
  db.exec(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS events (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL,
      username TEXT NOT NULL DEFAULT '',
      event_type TEXT NOT NULL,
      timestamp_utc TEXT NOT NULL,
      elapsed_seconds INTEGER NOT NULL DEFAULT 0,
      country TEXT NOT NULL DEFAULT 'Unknown',
      city TEXT NOT NULL DEFAULT 'Unknown',
      device_category TEXT NOT NULL DEFAULT 'desktop',
      browser_family TEXT NOT NULL DEFAULT 'Other',
      os_family TEXT NOT NULL DEFAULT 'Other',
      screen_dimensions TEXT NOT NULL DEFAULT '0x0',
      traffic_source TEXT NOT NULL DEFAULT 'Direct',
      is_returning INTEGER NOT NULL DEFAULT 0,
      metadata_json TEXT NOT NULL DEFAULT '{}'
    );
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS user_locks (
      username_key TEXT PRIMARY KEY,
      username TEXT NOT NULL,
      locked_until_utc TEXT,
      reason TEXT NOT NULL DEFAULT '',
      updated_at_utc TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS live_messages (
      id TEXT PRIMARY KEY,
      target_username TEXT NOT NULL,
      message TEXT NOT NULL,
      created_at_utc TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_live_messages_target ON live_messages(target_username);
  `);

  // Safe schema migration for existing SQLite databases missing username column
  const existingCols = db.prepare(`PRAGMA table_info(events)`).all();
  if (!existingCols.some((c) => c.name === 'username')) {
    db.exec(`ALTER TABLE events ADD COLUMN username TEXT NOT NULL DEFAULT ''`);
  }

  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_events_timestamp ON events(timestamp_utc);
    CREATE INDEX IF NOT EXISTS idx_events_type ON events(event_type);
    CREATE INDEX IF NOT EXISTS idx_events_username ON events(username);
  `);

  db.prepare(
    `INSERT OR IGNORE INTO settings (key, value) VALUES ('retention_days', '30')`
  ).run();

  const insertStmt = db.prepare(`
    INSERT INTO events (
      id, session_id, username, event_type, timestamp_utc, elapsed_seconds,
      country, city, device_category, browser_family, os_family,
      screen_dimensions, traffic_source, is_returning, metadata_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  function getRetentionDays() {
    const row = db
      .prepare(`SELECT value FROM settings WHERE key = 'retention_days'`)
      .get();
    const parsed = Number(row?.value);
    return Number.isFinite(parsed) && parsed >= 1
      ? Math.min(365, Math.round(parsed))
      : 30;
  }

  function pruneExpiredEvents() {
    const retentionDays = getRetentionDays();
    const cutoffIso = new Date(
      Date.now() - retentionDays * 24 * 60 * 60 * 1000
    ).toISOString();
    const result = db
      .prepare(`DELETE FROM events WHERE timestamp_utc < ?`)
      .run(cutoffIso);
    return Number(result.changes || 0);
  }

  function recordEvent(rawEvent, geo = {}) {
    const eventType = sanitizeString(rawEvent?.eventType, 32);
    if (!ALLOWED_EVENT_TYPES.has(eventType)) {
      return { accepted: false, error: 'Unsupported eventType' };
    }

    const sessionId = sanitizeString(rawEvent?.sessionId, 64);
    if (!sessionId) {
      return { accepted: false, error: 'Missing sessionId' };
    }

    const metadata = sanitizeMetadata(rawEvent?.metadata);
    const username =
      eventType === 'invalid_login'
        ? ''
        : sanitizeString(rawEvent?.username, 64) ||
          sanitizeString(metadata?.username, 64);

    const parsedDate = rawEvent?.timestamp ? new Date(rawEvent.timestamp) : new Date();
    const timestamp = Number.isNaN(parsedDate.getTime())
      ? new Date().toISOString()
      : parsedDate.toISOString();

    const elapsedSeconds =
      typeof rawEvent?.elapsedSeconds === 'number' && Number.isFinite(rawEvent.elapsedSeconds)
        ? Math.max(0, Math.min(86400, Math.round(rawEvent.elapsedSeconds)))
        : 0;

    const country =
      typeof geo === 'string'
        ? sanitizeString(geo, 32) || 'Unknown'
        : sanitizeString(geo?.country, 32) || 'Unknown';
    const city =
      typeof geo === 'object' ? sanitizeString(geo?.city, 48) || 'Unknown' : 'Unknown';

    const environment = sanitizeEnvironment(rawEvent?.environment);
    const id = crypto.randomUUID();

    pruneExpiredEvents();

    insertStmt.run(
      id,
      sessionId,
      username,
      eventType,
      timestamp,
      elapsedSeconds,
      country,
      city,
      environment.deviceCategory,
      environment.browserFamily,
      environment.osFamily,
      environment.screenDimensions,
      environment.trafficSource,
      environment.isReturning ? 1 : 0,
      JSON.stringify(metadata)
    );

    return {
      accepted: true,
      event: {
        id,
        sessionId,
        username,
        eventType,
        timestamp,
        elapsedSeconds,
        country,
        city,
        metadata,
        environment,
      },
    };
  }

  function mapRowToEvent(row) {
    let metadata = {};
    try {
      metadata = JSON.parse(row.metadata_json || '{}');
    } catch {
      metadata = {};
    }
    return {
      id: row.id,
      sessionId: row.session_id,
      username: row.username || '',
      eventType: row.event_type,
      timestamp: row.timestamp_utc,
      elapsedSeconds: row.elapsed_seconds,
      country: row.country,
      city: row.city,
      metadata,
      environment: {
        deviceCategory: row.device_category,
        deviceLabel: formatDeviceLabel(row.device_category),
        browserFamily: row.browser_family,
        osFamily: row.os_family,
        screenDimensions: row.screen_dimensions,
        trafficSource: row.traffic_source,
        isReturning: Boolean(row.is_returning),
      },
    };
  }

  function filterEvents(filters = {}) {
    pruneExpiredEvents();

    const clauses = [];
    const params = [];

    if (filters.from) {
      const fromMs = Date.parse(`${filters.from}T00:00:00.000Z`);
      if (Number.isFinite(fromMs)) {
        clauses.push('timestamp_utc >= ?');
        params.push(new Date(fromMs).toISOString());
      }
    }

    if (filters.to) {
      const toMs = Date.parse(`${filters.to}T23:59:59.999Z`);
      if (Number.isFinite(toMs)) {
        clauses.push('timestamp_utc <= ?');
        params.push(new Date(toMs).toISOString());
      }
    }

    const eventType = sanitizeString(filters.eventType, 32);
    if (eventType && eventType !== 'all') {
      clauses.push('event_type = ?');
      params.push(eventType);
    }

    const username = sanitizeString(filters.username, 64);
    if (username) {
      clauses.push('LOWER(username) = LOWER(?)');
      params.push(username);
    }

    const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    const rows = db
      .prepare(`SELECT * FROM events ${where} ORDER BY timestamp_utc DESC`)
      .all(...params);

    return rows.map(mapRowToEvent);
  }

  function extractButtonLabel(evt) {
    if (evt.eventType === 'button_click' && evt.metadata?.button) {
      return evt.metadata.button;
    }
    if (evt.eventType === 'continue_click') {
      return evt.metadata?.from ? `Continue (${evt.metadata.from})` : 'Continue';
    }
    if (evt.eventType === 'contact_click') {
      return 'Open WhatsApp Chat';
    }
    return '';
  }

  function buildAnalyticsFromEvents(matching) {
    const pageViews = matching.filter((e) => e.eventType === 'page_view');
    const logins = matching.filter((e) => e.eventType === 'login');
    const invalidLoginEvents = matching.filter((e) => e.eventType === 'invalid_login');
    const uniqueSessions = new Set(matching.map((e) => e.sessionId));
    const returningSessionsSet = new Set();

    const sessionMaxDuration = new Map();
    const sessionDevice = new Map();
    const sessionBrowser = new Map();
    const sessionOs = new Map();
    const sessionScreen = new Map();
    const sessionLocation = new Map();
    const sessionSource = new Map();
    const sessionDetailsMap = new Map();

    const sectionCounts = new Map();
    const pageDeviceDetails = new Map();
    const buttonDetails = new Map();
    const responseCounts = new Map();
    const themeCounts = new Map();

    const dailyMap = new Map();
    const weeklyMap = new Map();
    let buttonClicks = 0;

    for (const evt of matching) {
      const deviceLabel = formatDeviceLabel(evt.environment?.deviceCategory);
      const prevDur = sessionMaxDuration.get(evt.sessionId) || 0;
      if ((evt.elapsedSeconds || 0) > prevDur) {
        sessionMaxDuration.set(evt.sessionId, evt.elapsedSeconds || 0);
      }

      if (evt.environment?.isReturning) {
        returningSessionsSet.add(evt.sessionId);
      }

      const locLabel =
        evt.city && evt.city !== 'Unknown'
          ? `${evt.city}, ${evt.country || 'Unknown'}`
          : evt.country || 'Unknown';

      if (!sessionDevice.has(evt.sessionId)) {
        sessionDevice.set(evt.sessionId, deviceLabel);
        sessionBrowser.set(evt.sessionId, evt.environment?.browserFamily || 'Other');
        sessionOs.set(evt.sessionId, evt.environment?.osFamily || 'Other');
        sessionScreen.set(evt.sessionId, evt.environment?.screenDimensions || '0x0');
        sessionLocation.set(evt.sessionId, locLabel);
        sessionSource.set(evt.sessionId, evt.environment?.trafficSource || 'Direct');
      } else if (
        sessionLocation.get(evt.sessionId) === 'Unknown' &&
        locLabel !== 'Unknown'
      ) {
        sessionLocation.set(evt.sessionId, locLabel);
      }

      if (!sessionDetailsMap.has(evt.sessionId)) {
        sessionDetailsMap.set(evt.sessionId, {
          sessionId: evt.sessionId,
          username: evt.username || '',
          startedAtUtc: evt.timestamp,
          lastActivityUtc: evt.timestamp,
          durationSeconds: evt.elapsedSeconds || 0,
          device: deviceLabel,
          browser: evt.environment?.browserFamily || 'Other',
          os: evt.environment?.osFamily || 'Other',
          screen: evt.environment?.screenDimensions || '0x0',
          location: locLabel,
          source: evt.environment?.trafficSource || 'Direct',
          pages: new Set(),
          buttons: [],
        });
      }
      const sessInfo = sessionDetailsMap.get(evt.sessionId);
      if (Date.parse(evt.timestamp) < Date.parse(sessInfo.startedAtUtc)) {
        sessInfo.startedAtUtc = evt.timestamp;
      }
      if (Date.parse(evt.timestamp) > Date.parse(sessInfo.lastActivityUtc)) {
        sessInfo.lastActivityUtc = evt.timestamp;
      }
      if ((evt.elapsedSeconds || 0) > sessInfo.durationSeconds) {
        sessInfo.durationSeconds = evt.elapsedSeconds || 0;
      }

      if (evt.eventType === 'section_view' && evt.metadata?.section) {
        const sec = evt.metadata.section;
        sectionCounts.set(sec, (sectionCounts.get(sec) || 0) + 1);
        sessInfo.pages.add(sec);

        if (!pageDeviceDetails.has(sec)) {
          pageDeviceDetails.set(sec, {
            page: sec,
            views: 0,
            mobileViews: 0,
            pcViews: 0,
            tabletViews: 0,
            lastVisitedUtc: evt.timestamp,
          });
        }
        const pd = pageDeviceDetails.get(sec);
        pd.views += 1;
        if (deviceLabel === 'Mobile') pd.mobileViews += 1;
        else if (deviceLabel === 'Tablet') pd.tabletViews += 1;
        else pd.pcViews += 1;
        if (Date.parse(evt.timestamp) > Date.parse(pd.lastVisitedUtc)) {
          pd.lastVisitedUtc = evt.timestamp;
        }
      }

      const btnLabel = extractButtonLabel(evt);
      if (btnLabel) {
        buttonClicks += 1;
        sessInfo.buttons.push(btnLabel);

        if (!buttonDetails.has(btnLabel)) {
          buttonDetails.set(btnLabel, {
            button: btnLabel,
            count: 0,
            mobileCount: 0,
            pcCount: 0,
            tabletCount: 0,
            lastClickedUtc: evt.timestamp,
          });
        }
        const bd = buttonDetails.get(btnLabel);
        bd.count += 1;
        if (deviceLabel === 'Mobile') bd.mobileCount += 1;
        else if (deviceLabel === 'Tablet') bd.tabletCount += 1;
        else bd.pcCount += 1;
        if (Date.parse(evt.timestamp) > Date.parse(bd.lastClickedUtc)) {
          bd.lastClickedUtc = evt.timestamp;
        }
      }

      if (
        (evt.eventType === 'response_select' ||
          evt.eventType === 'response_submitted') &&
        evt.metadata?.response
      ) {
        const resp = evt.metadata.response;
        responseCounts.set(resp, (responseCounts.get(resp) || 0) + 1);
      }

      if (evt.eventType === 'theme_select' && evt.metadata?.theme) {
        const thm = evt.metadata.theme;
        themeCounts.set(thm, (themeCounts.get(thm) || 0) + 1);
      }

      const dayKey = evt.timestamp.slice(0, 10);
      if (!dailyMap.has(dayKey)) {
        dailyMap.set(dayKey, { views: 0, sessions: new Set() });
      }
      const dayBucket = dailyMap.get(dayKey);
      dayBucket.sessions.add(evt.sessionId);
      if (evt.eventType === 'page_view' || evt.eventType === 'login') {
        dayBucket.views += 1;
      }

      const weekKey = getIsoWeekKey(evt.timestamp);
      if (!weeklyMap.has(weekKey)) {
        weeklyMap.set(weekKey, 0);
      }
      if (evt.eventType === 'page_view' || evt.eventType === 'login') {
        weeklyMap.set(weekKey, weeklyMap.get(weekKey) + 1);
      }
    }

    const totalDurations = Array.from(sessionMaxDuration.values());
    const totalTimeSpentSeconds = totalDurations.reduce((a, b) => a + b, 0);
    const avgSessionDurationSeconds =
      totalDurations.length > 0
        ? Math.round(totalTimeSpentSeconds / totalDurations.length)
        : 0;

    const tallySessionAttr = (sessionAttrMap) => {
      const counts = new Map();
      for (const val of sessionAttrMap.values()) {
        counts.set(val, (counts.get(val) || 0) + 1);
      }
      return countMapToSortedArray(counts);
    };

    const sections = countMapToSortedArray(sectionCounts);
    const responses = countMapToSortedArray(responseCounts);
    const voluntarySubmissions = responses.reduce((sum, item) => sum + item.count, 0);

    const dailyTraffic = Array.from(dailyMap.entries())
      .map(([date, bucket]) => ({
        date,
        views: bucket.views,
        sessions: bucket.sessions.size,
      }))
      .sort((a, b) => a.date.localeCompare(b.date));

    const weeklyTraffic = Array.from(weeklyMap.entries())
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.label.localeCompare(a.label));

    const sortedLogins = [...logins].sort(
      (a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp)
    );
    const lastLoginUtc =
      sortedLogins[0]?.timestamp || matching[0]?.timestamp || null;
    const firstLoginUtc =
      sortedLogins[sortedLogins.length - 1]?.timestamp ||
      matching[matching.length - 1]?.timestamp ||
      null;

    const sessions = Array.from(sessionDetailsMap.values())
      .map((s) => ({
        ...s,
        pages: Array.from(s.pages),
        buttons: [...s.buttons].reverse(),
      }))
      .sort((a, b) => Date.parse(b.startedAtUtc) - Date.parse(a.startedAtUtc));

    const invalidUsernameCounts = new Map();
    const invalidLoginAttempts = invalidLoginEvents
      .map((evt) => {
        const attemptedUsername =
          sanitizeString(evt.metadata?.attemptedUsername, 80) || '(empty)';
        invalidUsernameCounts.set(
          attemptedUsername,
          (invalidUsernameCounts.get(attemptedUsername) || 0) + 1
        );
        return {
          id: evt.id,
          attemptedUsername,
          timestamp: evt.timestamp,
          device: formatDeviceLabel(evt.environment?.deviceCategory),
          browser: evt.environment?.browserFamily || 'Other',
          os: evt.environment?.osFamily || 'Other',
          screen: evt.environment?.screenDimensions || '0x0',
          location:
            evt.city && evt.city !== 'Unknown'
              ? `${evt.city}, ${evt.country || 'Unknown'}`
              : evt.country || 'Unknown',
          source: evt.environment?.trafficSource || 'Direct',
        };
      })
      .sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp));

    return {
      summary: {
        totalLogins: logins.length,
        invalidLoginCount: invalidLoginAttempts.length,
        lastLoginUtc,
        firstLoginUtc,
        totalPageViews: pageViews.length,
        uniqueSessions: uniqueSessions.size,
        returningSessions: returningSessionsSet.size,
        avgSessionDurationSeconds,
        totalTimeSpentSeconds,
        buttonClicks,
        voluntarySubmissions,
        mostVisitedSection: sections[0]?.label || null,
      },
      dailyTraffic,
      weeklyTraffic,
      sections,
      pagesVisited: Array.from(pageDeviceDetails.values()).sort(
        (a, b) => b.views - a.views
      ),
      buttonsClicked: Array.from(buttonDetails.values()).sort(
        (a, b) => b.count - a.count
      ),
      invalidLoginAttempts,
      invalidUsernames: countMapToSortedArray(invalidUsernameCounts),
      responses,
      themes: countMapToSortedArray(themeCounts),
      devices: tallySessionAttr(sessionDevice),
      browsers: tallySessionAttr(sessionBrowser),
      operatingSystems: tallySessionAttr(sessionOs),
      screens: tallySessionAttr(sessionScreen),
      locations: tallySessionAttr(sessionLocation),
      sources: tallySessionAttr(sessionSource),
      sessions,
    };
  }

  function getOverview(filters = {}) {
    const matching = filterEvents(filters);
    return buildAnalyticsFromEvents(matching);
  }

  function getUsersList(knownUsernames = []) {
    pruneExpiredEvents();

    const orderedNames = [];
    const seenLower = new Set();

    const addUser = (rawName) => {
      const clean = sanitizeString(rawName, 64);
      if (!clean) return;
      const lower = clean.toLowerCase();
      if (!seenLower.has(lower)) {
        seenLower.add(lower);
        orderedNames.push(clean);
      }
    };

    for (const name of knownUsernames) {
      addUser(name);
    }

    const dbUserRows = db
      .prepare(`SELECT DISTINCT username FROM events WHERE username != '' ORDER BY username ASC`)
      .all();
    for (const row of dbUserRows) {
      addUser(row.username);
    }

    return orderedNames.map((username) => {
      const userEvents = filterEvents({ username });
      const analytics = buildAnalyticsFromEvents(userEvents);
      const lockStatus = getUserLockStatus(username);
      return {
        username,
        hasLoggedIn: userEvents.length > 0,
        lastLoginUtc: analytics.summary.lastLoginUtc,
        totalLogins: analytics.summary.totalLogins,
        totalSessions: analytics.summary.uniqueSessions,
        totalEvents: userEvents.length,
        lastDevice: userEvents[0]?.environment?.deviceLabel || '—',
        devices: analytics.devices,
        pagesVisitedCount: analytics.pagesVisited.length,
        buttonsClickedCount: analytics.summary.buttonClicks,
        lockStatus,
      };
    });
  }

  function getUserDetails(username, filters = {}) {
    const cleanUser = sanitizeString(username, 64);
    const events = filterEvents({ ...filters, username: cleanUser });
    const analytics = buildAnalyticsFromEvents(events);
    return {
      username: cleanUser,
      lockStatus: getUserLockStatus(cleanUser),
      ...analytics,
      timeline: events,
    };
  }

  function getUserLockStatus(username) {
    const cleanUser = sanitizeString(username, 64);
    if (!cleanUser) {
      return { locked: false, lockedUntilUtc: null, remainingSeconds: 0, reason: '' };
    }
    const key = cleanUser.toLowerCase();
    const row = db
      .prepare(`SELECT * FROM user_locks WHERE username_key = ?`)
      .get(key);
    if (!row) {
      return { locked: false, lockedUntilUtc: null, remainingSeconds: 0, reason: '' };
    }

    if (row.locked_until_utc) {
      const expiresMs = Date.parse(row.locked_until_utc);
      if (!Number.isFinite(expiresMs) || expiresMs <= Date.now()) {
        db.prepare(`DELETE FROM user_locks WHERE username_key = ?`).run(key);
        return { locked: false, lockedUntilUtc: null, remainingSeconds: 0, reason: '' };
      }
      return {
        locked: true,
        lockedUntilUtc: row.locked_until_utc,
        remainingSeconds: Math.max(1, Math.ceil((expiresMs - Date.now()) / 1000)),
        reason: row.reason || '',
      };
    }

    return {
      locked: true,
      lockedUntilUtc: null,
      remainingSeconds: null,
      reason: row.reason || '',
    };
  }

  function setUserLock(username, { minutes = null, reason = '' } = {}) {
    const cleanUser = sanitizeString(username, 64);
    if (!cleanUser) {
      return { ok: false, error: 'Missing username' };
    }
    const key = cleanUser.toLowerCase();
    const parsedMinutes =
      typeof minutes === 'number' && Number.isFinite(minutes) && minutes > 0
        ? Math.min(60 * 24 * 30, minutes)
        : null;
    const lockedUntilUtc = parsedMinutes
      ? new Date(Date.now() + parsedMinutes * 60 * 1000).toISOString()
      : null;
    const cleanReason = sanitizeString(reason, 200);
    const nowIso = new Date().toISOString();

    db.prepare(`
      INSERT OR REPLACE INTO user_locks (
        username_key, username, locked_until_utc, reason, updated_at_utc
      ) VALUES (?, ?, ?, ?, ?)
    `).run(key, cleanUser, lockedUntilUtc, cleanReason, nowIso);

    return { ok: true, lockStatus: getUserLockStatus(cleanUser) };
  }

  function unlockUser(username) {
    const cleanUser = sanitizeString(username, 64);
    if (!cleanUser) return { ok: false, error: 'Missing username' };
    db.prepare(`DELETE FROM user_locks WHERE username_key = ?`).run(
      cleanUser.toLowerCase()
    );
    return { ok: true, lockStatus: getUserLockStatus(cleanUser) };
  }

  function sendLiveMessage({ targetUsername = '*', message = '' } = {}) {
    const cleanTarget = sanitizeString(targetUsername, 64) || '*';
    const cleanMsg = sanitizeString(message, 400);
    if (!cleanMsg) {
      return { ok: false, error: 'Message cannot be empty' };
    }
    const id = crypto.randomUUID();
    const createdAtUtc = new Date().toISOString();
    db.prepare(`
      INSERT INTO live_messages (id, target_username, message, created_at_utc)
      VALUES (?, ?, ?, ?)
    `).run(id, cleanTarget, cleanMsg, createdAtUtc);
    return {
      ok: true,
      liveMessage: {
        id,
        targetUsername: cleanTarget,
        message: cleanMsg,
        createdAtUtc,
      },
    };
  }

  function getLiveMessagesForUser(username) {
    const cleanUser = sanitizeString(username, 64);
    const rows = cleanUser
      ? db
          .prepare(
            `SELECT * FROM live_messages WHERE target_username = '*' OR LOWER(target_username) = LOWER(?) ORDER BY created_at_utc DESC LIMIT 20`
          )
          .all(cleanUser)
      : db
          .prepare(
            `SELECT * FROM live_messages WHERE target_username = '*' ORDER BY created_at_utc DESC LIMIT 20`
          )
          .all();

    return rows.map((r) => ({
      id: r.id,
      targetUsername: r.target_username,
      message: r.message,
      createdAtUtc: r.created_at_utc,
    }));
  }

  function listLiveMessages() {
    const rows = db
      .prepare(`SELECT * FROM live_messages ORDER BY created_at_utc DESC LIMIT 50`)
      .all();
    return rows.map((r) => ({
      id: r.id,
      targetUsername: r.target_username,
      message: r.message,
      createdAtUtc: r.created_at_utc,
    }));
  }

  function deleteLiveMessage(id) {
    const cleanId = sanitizeString(id, 64);
    if (!cleanId) return { ok: false };
    db.prepare(`DELETE FROM live_messages WHERE id = ?`).run(cleanId);
    return { ok: true };
  }

  function getSettings() {
    return { retentionDays: getRetentionDays() };
  }

  function updateSettings({ retentionDays }) {
    if (typeof retentionDays === 'number' && Number.isFinite(retentionDays)) {
      const clamped = Math.max(1, Math.min(365, Math.round(retentionDays)));
      db.prepare(
        `INSERT OR REPLACE INTO settings (key, value) VALUES ('retention_days', ?)`
      ).run(String(clamped));
    }
    const prunedCount = pruneExpiredEvents();
    return { retentionDays: getRetentionDays(), prunedCount };
  }

  function purgeAllEvents() {
    db.prepare(`DELETE FROM events`).run();
    return { cleared: true };
  }

  function close() {
    db.close();
  }

  return {
    recordEvent,
    filterEvents,
    getOverview,
    getUsersList,
    getUserDetails,
    getUserLockStatus,
    setUserLock,
    unlockUser,
    sendLiveMessage,
    getLiveMessagesForUser,
    listLiveMessages,
    deleteLiveMessage,
    getSettings,
    updateSettings,
    purgeAllEvents,
    close,
  };
}
