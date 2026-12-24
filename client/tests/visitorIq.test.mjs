import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';
import { after, describe, it } from 'node:test';
import { DEFAULT_THEME_ID, THEMES, getThemeById } from '../src/config/themes.js';
import {
  detectBrowserFamily,
  detectDeviceCategory,
  detectOsFamily,
  extractReferrerSource,
} from '../src/services/visitorIq.js';
import { createVisitorIqHandler } from '../visitoriq-server/server.mjs';
import { createVisitorStore } from '../visitoriq-server/store.mjs';

async function invokeHandler(handler, { method = 'GET', url, headers = {}, body } = {}) {
  const payload =
    body === undefined ? null : Buffer.from(JSON.stringify(body), 'utf8');
  const req = Readable.from(payload ? [payload] : []);
  req.method = method;
  req.url = url;
  req.headers = { host: 'localhost', ...headers };
  req.socket = { remoteAddress: '127.0.0.1' };

  return new Promise((resolve, reject) => {
    const chunks = [];
    let statusCode = 200;
    const responseHeaders = {};

    const res = {
      writeHead(status, hdrs = {}) {
        statusCode = status;
        for (const [k, v] of Object.entries(hdrs)) {
          responseHeaders[k.toLowerCase()] = v;
        }
      },
      end(chunk) {
        if (chunk) {
          chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
        }
        const text = Buffer.concat(chunks).toString('utf8');
        let json = null;
        if ((responseHeaders['content-type'] || '').includes('application/json')) {
          json = JSON.parse(text);
        }
        resolve({ status: statusCode, headers: responseHeaders, text, json });
      },
    };

    Promise.resolve(handler(req, res)).catch(reject);
  });
}

describe('Themes & Per-User SQLite Analytics', () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'visitoriq-sqlite-'));
  const dbFile = path.join(tempDir, 'visitoriq.db');
  const store = createVisitorStore(dbFile);

  after(() => {
    store.close();
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('defaults to Moonlight and excludes Minimal Elegance', () => {
    assert.equal(DEFAULT_THEME_ID, 'moonlight');
    assert.equal(THEMES.length, 4);
    assert.deepEqual(
      THEMES.map((t) => t.id),
      ['moonlight', 'midnight-romance', 'rose-noir', 'starlit-dreams']
    );
    assert.equal(getThemeById('unknown').id, 'moonlight');
  });

  it('parses visitor environment safely', () => {
    assert.equal(
      detectDeviceCategory(
        'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile/15E148',
        430
      ),
      'mobile'
    );
    assert.equal(
      detectDeviceCategory(
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
        1440
      ),
      'desktop'
    );
    assert.equal(
      detectBrowserFamily(
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/125.0.0.0 Safari/537.36'
      ),
      'Chrome'
    );
    assert.equal(
      detectOsFamily('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)'),
      'iOS'
    );
    assert.equal(
      extractReferrerSource('https://l.instagram.com/abc', 'props.karthikeyantech.in'),
      'l.instagram.com'
    );
  });

  it('tracks per-user logins, mobile vs PC pages, and button clicks in SQLite', async () => {
    const handler = createVisitorIqHandler({
      customStore: store,
      adminPassword: 'super-secret-test-password',
      sessionSecret: 'test-session-secret-0123456789abcdef',
      allowedUsers: ['Karthikeyan', 'AK', 'Sung'],
    });

    const unauthRes = await invokeHandler(handler, {
      method: 'GET',
      url: '/api/visitoriq/admin/users',
    });
    assert.equal(unauthRes.status, 401);

    const mobileEnv = {
      deviceCategory: 'mobile',
      browserFamily: 'Safari',
      osFamily: 'iOS',
      screenDimensions: '430x932',
      trafficSource: 'Direct',
      isReturning: false,
    };

    const pcEnv = {
      deviceCategory: 'desktop',
      browserFamily: 'Chrome',
      osFamily: 'macOS',
      screenDimensions: '1440x900',
      trafficSource: 'Direct',
      isReturning: true,
    };

    await invokeHandler(handler, {
      method: 'POST',
      url: '/api/visitoriq/events',
      headers: { 'content-type': 'application/json', 'x-country-code': 'IN' },
      body: {
        sessionId: 'sess-k-1',
        username: 'Karthikeyan',
        eventType: 'login',
        timestamp: new Date().toISOString(),
        elapsedSeconds: 5,
        metadata: { username: 'Karthikeyan' },
        environment: mobileEnv,
      },
    });

    await invokeHandler(handler, {
      method: 'POST',
      url: '/api/visitoriq/events',
      headers: { 'content-type': 'application/json' },
      body: {
        sessionId: 'sess-k-1',
        username: 'Karthikeyan',
        eventType: 'section_view',
        timestamp: new Date().toISOString(),
        elapsedSeconds: 20,
        metadata: { section: 'story' },
        environment: mobileEnv,
      },
    });

    await invokeHandler(handler, {
      method: 'POST',
      url: '/api/visitoriq/events',
      headers: { 'content-type': 'application/json' },
      body: {
        sessionId: 'sess-k-2',
        username: 'Karthikeyan',
        eventType: 'section_view',
        timestamp: new Date().toISOString(),
        elapsedSeconds: 45,
        metadata: { section: 'story' },
        environment: pcEnv,
      },
    });

    await invokeHandler(handler, {
      method: 'POST',
      url: '/api/visitoriq/events',
      headers: { 'content-type': 'application/json' },
      body: {
        sessionId: 'sess-k-2',
        username: 'Karthikeyan',
        eventType: 'button_click',
        timestamp: new Date().toISOString(),
        elapsedSeconds: 50,
        metadata: { button: "I'd like to talk to you ❤️", section: 'choice' },
        environment: pcEnv,
      },
    });

    const loginRes = await invokeHandler(handler, {
      method: 'POST',
      url: '/api/visitoriq/admin/login',
      headers: { 'content-type': 'application/json' },
      body: { password: 'super-secret-test-password' },
    });
    assert.equal(loginRes.status, 200);
    const cookiePair = loginRes.headers['set-cookie'].split(';')[0];

    const usersRes = await invokeHandler(handler, {
      method: 'GET',
      url: '/api/visitoriq/admin/users?users=Karthikeyan,AK,Sung',
      headers: { cookie: cookiePair },
    });
    assert.equal(usersRes.status, 200);
    assert.equal(usersRes.json.users.length, 3);
    assert.equal(usersRes.json.users[0].username, 'Karthikeyan');
    assert.equal(usersRes.json.users[0].totalLogins, 1);
    assert.equal(usersRes.json.users[1].hasLoggedIn, false);

    const detailRes = await invokeHandler(handler, {
      method: 'GET',
      url: '/api/visitoriq/admin/users/Karthikeyan',
      headers: { cookie: cookiePair },
    });
    assert.equal(detailRes.status, 200);
    assert.equal(detailRes.json.username, 'Karthikeyan');
    assert.ok(detailRes.json.summary.lastLoginUtc);
    assert.equal(detailRes.json.pagesVisited[0].page, 'story');
    assert.equal(detailRes.json.pagesVisited[0].mobileViews, 1);
    assert.equal(detailRes.json.pagesVisited[0].pcViews, 1);
    assert.equal(
      detailRes.json.buttonsClicked[0].button,
      "I'd like to talk to you ❤️"
    );
    assert.equal(detailRes.json.buttonsClicked[0].pcCount, 1);
    assert.equal(detailRes.json.sessions.length, 2);
  });
});
