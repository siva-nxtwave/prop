import crypto from 'node:crypto';

export const SESSION_COOKIE_NAME = 'visitoriq_session';

function sha256(value) {
  return crypto.createHash('sha256').update(String(value)).digest();
}

export function verifyAdminPassword(enteredPassword, expectedPassword) {
  if (
    typeof enteredPassword !== 'string' ||
    typeof expectedPassword !== 'string' ||
    !enteredPassword ||
    !expectedPassword
  ) {
    return false;
  }

  const enteredHash = sha256(enteredPassword);
  const expectedHash = sha256(expectedPassword);
  return crypto.timingSafeEqual(enteredHash, expectedHash);
}

export function createSessionToken(secret, ttlSeconds = 60 * 60 * 12) {
  const payload = {
    role: 'admin',
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
    nonce: crypto.randomBytes(12).toString('hex'),
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString(
    'base64url'
  );
  const signature = crypto
    .createHmac('sha256', secret)
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${signature}`;
}

export function verifySessionToken(token, secret) {
  if (typeof token !== 'string' || !token.includes('.') || !secret) {
    return false;
  }

  const [encodedPayload, signature] = token.split('.');
  if (!encodedPayload || !signature) return false;

  const expectedSig = crypto
    .createHmac('sha256', secret)
    .update(encodedPayload)
    .digest('base64url');

  const sigBuf = Buffer.from(signature, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length) return false;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return false;

  try {
    const parsed = JSON.parse(
      Buffer.from(encodedPayload, 'base64url').toString('utf8')
    );
    return (
      parsed?.role === 'admin' &&
      typeof parsed?.exp === 'number' &&
      parsed.exp > Math.floor(Date.now() / 1000)
    );
  } catch {
    return false;
  }
}

export function parseCookies(cookieHeader = '') {
  const cookies = {};
  for (const part of String(cookieHeader).split(';')) {
    const eqIndex = part.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = part.slice(0, eqIndex).trim();
    const val = part.slice(eqIndex + 1).trim();
    if (key) {
      cookies[key] = decodeURIComponent(val);
    }
  }
  return cookies;
}
