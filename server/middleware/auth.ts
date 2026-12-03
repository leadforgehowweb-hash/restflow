import { NextFunction, Request, Response } from 'express';
import { store, verifyGuestToken, verifyStaffToken } from '../store';
import { Permission } from '../../src/types/restaurant';

export interface AuthedRequest extends Request {
  staffId?: string;
  deviceId?: string | null;
  isStaffPreview?: boolean;
  guestTableId?: string;
}

export type BroadcastFn = (eventType: string, meta?: Record<string, unknown>) => void;

export const DEVICE_COOKIE_NAME = 'sg_device_token';
export const GUEST_COOKIE_NAME = 'sg_guest_token';

export function parseCookies(req: Request): Record<string, string> {
  const header = req.headers.cookie;
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const eq = part.indexOf('=');
    if (eq === -1) continue;
    const key = part.slice(0, eq).trim();
    const val = part.slice(eq + 1).trim();
    if (key) {
      try {
        out[key] = decodeURIComponent(val);
      } catch {
        out[key] = val;
      }
    }
  }
  return out;
}

export function isHttpsRequest(req: Request): boolean {
  const xfProto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim();
  return req.secure || xfProto === 'https';
}

export function setDeviceCookie(res: Response, req: Request, token: string) {
  const https = isHttpsRequest(req);
  const parts = [
    `${DEVICE_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'Max-Age=2592000',
  ];
  if (https) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

export function clearDeviceCookie(res: Response, req: Request) {
  const https = isHttpsRequest(req);
  const parts = [
    `${DEVICE_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'Max-Age=0',
  ];
  if (https) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

export function setGuestCookie(res: Response, req: Request, token: string) {
  const https = isHttpsRequest(req);
  const parts = [
    `${GUEST_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'Max-Age=43200', // 12 hours max single meal visit
  ];
  if (https) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

export function clearGuestCookie(res: Response, req: Request) {
  const https = isHttpsRequest(req);
  const parts = [
    `${GUEST_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'Max-Age=0',
  ];
  if (https) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

export function verifySameOriginOrCustomHeader(req: Request, res: Response, next: NextFunction) {
  const hasCustomHeader = Boolean(req.headers['x-requested-with']);
  const origin = req.headers.origin;
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      if (originHost === host || hasCustomHeader) {
        next();
        return;
      }
      res.status(403).json({ error: 'Cross-origin cookie request rejected.' });
      return;
    } catch {
      // fall through
    }
  }
  if (hasCustomHeader || !origin) {
    next();
    return;
  }
  res.status(403).json({ error: 'Invalid request origin.' });
}

export function extractBearerVerified(req: Request) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) return null;
  const verified = verifyStaffToken(token);
  if (!verified) return null;
  if (verified.deviceId && store.isDeviceRevoked(verified.deviceId)) return null;
  const member = store.getStaffById(verified.staffId);
  if (!member) return null;
  return { staffId: member.id, deviceId: verified.deviceId };
}

export function requireStaffPermission(permission?: Permission) {
  return (req: AuthedRequest, res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const verified = verifyStaffToken(token);
    if (!verified) {
      res.status(401).json({
        error: 'Authorized staff or device session required. Please sign in.',
      });
      return;
    }
    if (verified.deviceId && store.isDeviceRevoked(verified.deviceId)) {
      res.status(401).json({
        error: 'This mobile device was revoked by the Primary Owner.',
      });
      return;
    }
    const member = store.getStaffById(verified.staffId);
    if (!member) {
      res.status(401).json({ error: 'Staff account not found.' });
      return;
    }
    if (permission && !store.hasPermission(member.id, permission)) {
      res.status(403).json({
        error: `Access denied: ${member.role.toUpperCase()} role lacks "${permission}" permission.`,
      });
      return;
    }
    req.staffId = member.id;
    req.deviceId = verified.deviceId;
    next();
  };
}

export function extractVerifiedGuestSession(
  req: Request,
  expectedTableId?: string
): { valid: boolean; isStaffPreview: boolean; tableId?: string; sessionId?: string } {
  const staffBearer = extractBearerVerified(req);
  if (staffBearer) {
    return { valid: true, isStaffPreview: true, tableId: expectedTableId };
  }
  const headerToken = String(req.headers['x-guest-token'] || '').trim();
  const cookies = parseCookies(req);
  const cookieToken = cookies[GUEST_COOKIE_NAME] || '';
  const candidates = [headerToken, cookieToken].filter(Boolean);
  for (const token of candidates) {
    const parsed = verifyGuestToken(token);
    if (!parsed) continue;
    if (expectedTableId && parsed.tableId !== expectedTableId) continue;
    if (store.verifyGuestTableSession(parsed.tableId, parsed.sessionId, parsed.accessNonce)) {
      return {
        valid: true,
        isStaffPreview: false,
        tableId: parsed.tableId,
        sessionId: parsed.sessionId,
      };
    }
  }
  return { valid: false, isStaffPreview: false };
}

export function requireValidGuestOrStaffSession(
  req: AuthedRequest,
  res: Response,
  next: NextFunction
) {
  const targetTableId = String(
    req.body?.tableId || req.body?.tableA || req.query?.tableId || ''
  ).trim();
  const staffBearer = extractBearerVerified(req);
  if (staffBearer) {
    req.staffId = staffBearer.staffId;
    req.deviceId = staffBearer.deviceId;
    req.isStaffPreview = true;
    req.guestTableId = targetTableId || undefined;
    next();
    return;
  }

  const pubState = store.getGuestSafeState();
  const targetTable = pubState.tables.find((t) => t.id === targetTableId);
  if (targetTable?.guestAccessLocked) {
    res.status(403).json({
      code: 'SESSION_LOCKED',
      error: 'This table QR access is locked by staff. Ask your waiter to unlock.',
    });
    return;
  }

  const lockRequired = pubState.settings.requireTableSessionLock !== false;
  if (!lockRequired) {
    next();
    return;
  }

  if (!targetTableId) {
    res.status(400).json({ error: 'Table ID is required.' });
    return;
  }

  const guestCheck = extractVerifiedGuestSession(req, targetTableId);
  if (!guestCheck.valid) {
    res.status(403).json({
      code: 'SESSION_LOCKED',
      error:
        'Your table session has ended or is not activated yet. Ask your waiter for the 4-digit Table Code or tap Request Activation.',
    });
    return;
  }

  req.isStaffPreview = false;
  req.guestTableId = guestCheck.tableId;
  next();
}

export function requirePrimaryOwner(req: AuthedRequest, res: Response, next: NextFunction) {
  requireStaffPermission('rbac:manage')(req, res, () => {
    if (!req.staffId || !store.isPrimaryOwner(req.staffId)) {
      res.status(403).json({
        error: 'Only the Primary Owner can manage staff accounts, PINs, or mobile device access.',
      });
      return;
    }
    next();
  });
}
