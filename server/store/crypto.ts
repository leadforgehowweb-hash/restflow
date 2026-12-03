import crypto from 'crypto';

const IS_VERCEL = Boolean(process.env.VERCEL || process.env.VERCEL_ENV || process.env.NOW_REGION);

const DEFAULT_SERVER_SECRET = sha256Hex(
  `howweb-labs-secret:${process.env.VERCEL_PROJECT_ID || process.env.VERCEL_PROJECT_PRODUCTION_URL || 'howweb-labs-restaurant-os-default-secret'}`
);

const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : IS_VERCEL
    ? DEFAULT_SERVER_SECRET
    : crypto.randomBytes(32).toString('hex');

export function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

export function hashPin(pin: string, existingSalt?: string): { hash: string; salt: string } {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(pin, salt, 64).toString('hex');
  return { hash: derived, salt };
}

export function verifyPinHash(pin: string, hash: string, salt: string): boolean {
  const derived = crypto.scryptSync(pin, salt, 64);
  const stored = Buffer.from(hash, 'hex');
  if (derived.length !== stored.length) return false;
  return crypto.timingSafeEqual(derived, stored);
}

export function signStaffToken(staffId: string, deviceId?: string | null): string {
  const issuedAt = Date.now();
  const payload = Buffer.from(
    JSON.stringify({ staffId, deviceId: deviceId || null, issuedAt })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifyStaffToken(
  token: string
): { staffId: string; deviceId: string | null; issuedAt: number } | null {
  if (!token || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (typeof parsed.staffId === 'string') {
      return {
        staffId: parsed.staffId,
        deviceId: typeof parsed.deviceId === 'string' ? parsed.deviceId : null,
        issuedAt: Number(parsed.issuedAt || 0),
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function signDeviceCookieToken(deviceId: string, secret: string): string {
  const payload = Buffer.from(JSON.stringify({ deviceId, secret })).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifyDeviceCookieToken(
  token: string
): { deviceId: string; secret: string } | null {
  if (!token || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (typeof parsed.deviceId === 'string' && typeof parsed.secret === 'string') {
      return { deviceId: parsed.deviceId, secret: parsed.secret };
    }
    return null;
  } catch {
    return null;
  }
}

export function generateTablePin(): string {
  return String(crypto.randomInt(1000, 10000));
}

export function signGuestToken(tableId: string, sessionId: string, accessNonce: string): string {
  const issuedAt = Date.now();
  const payload = Buffer.from(
    JSON.stringify({ tableId, sessionId, accessNonce, issuedAt })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifyGuestToken(
  token: string
): { tableId: string; sessionId: string; accessNonce: string; issuedAt: number } | null {
  if (!token || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (
      typeof parsed.tableId === 'string' &&
      typeof parsed.sessionId === 'string' &&
      typeof parsed.accessNonce === 'string'
    ) {
      return {
        tableId: parsed.tableId,
        sessionId: parsed.sessionId,
        accessNonce: parsed.accessNonce,
        issuedAt: Number(parsed.issuedAt || 0),
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function sanitizePhotoUrl(raw: unknown): string | null | undefined {
  if (raw === undefined) return undefined;
  if (raw === null || raw === '') return null;
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (
    /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(trimmed) &&
    trimmed.length <= 1_800_000
  ) {
    return trimmed;
  }
  if (trimmed.startsWith('/src/') || trimmed.startsWith('/assets/')) {
    return trimmed;
  }
  return undefined;
}

