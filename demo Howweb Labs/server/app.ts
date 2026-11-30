import express, { Express } from 'express';
import os from 'os';
import { BroadcastFn, extractBearerVerified } from './middleware/auth';
import { registerAuthAndStaffRoutes } from './routes/authRoutes';
import { registerFinanceCrmRoutes } from './routes/financeRoutes';
import { registerFloorKdsMenuRoutes } from './routes/floorKdsRoutes';
import { registerGuestRoutes } from './routes/guestRoutes';
import { registerInventoryRoutes } from './routes/inventoryRoutes';
import { store } from './store';

export interface NetworkInfoPayload {
  port: number;
  ips: string[];
  origins: string[];
  preferredOrigin: string;
  isVercel: boolean;
  storageMode: 'upstash_redis' | 'vercel_tmp' | 'local_file';
}

export function getLanNetworkInfo(port: number, reqOrigin?: string): NetworkInfoPayload {
  const isVercel = Boolean(process.env.VERCEL);
  const storageMode = store.getStorageMode();

  if (isVercel) {
    const cleaned = (reqOrigin || '').trim().replace(/\/+$/, '');
    const vercelEnvUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : '';
    const preferredOrigin = cleaned || vercelEnvUrl || `http://localhost:${port}`;
    return {
      port,
      ips: [],
      origins: [preferredOrigin],
      preferredOrigin,
      isVercel: true,
      storageMode,
    };
  }

  const ifaces = os.networkInterfaces();
  const candidates: { ip: string; iface: string; score: number }[] = [];

  for (const [name, addrs] of Object.entries(ifaces)) {
    if (!addrs) continue;
    for (const addr of addrs) {
      if (addr.family !== 'IPv4' || addr.internal) continue;
      const ip = addr.address;
      const lower = name.toLowerCase();
      let score = 0;
      if (ip.startsWith('192.168.')) score += 50;
      else if (ip.startsWith('10.')) score += 40;
      else if (ip.startsWith('172.')) score += 30;
      if (
        lower.includes('wi-fi') ||
        lower.includes('wifi') ||
        lower.includes('wlan') ||
        lower.includes('en0')
      ) {
        score += 30;
      }
      if (
        lower.includes('virtual') ||
        lower.includes('vmware') ||
        lower.includes('vbox') ||
        lower.includes('docker')
      ) {
        score -= 40;
      }
      candidates.push({ ip, iface: name, score });
    }
  }

  candidates.sort((a, b) => b.score - a.score);
  const ips = Array.from(new Set(candidates.map((c) => c.ip)));
  const origins = ips.map((ip) => `http://${ip}:${port}`);
  const preferredOrigin = origins[0] || `http://localhost:${port}`;

  return {
    port,
    ips,
    origins,
    preferredOrigin,
    isVercel: false,
    storageMode,
  };
}

export function createRestaurantApp(
  broadcastState: BroadcastFn,
  port = Number(process.env.PORT || 3000)
): Express {
  const app = express();
  app.set('trust proxy', 1);
  app.use((req, _res, next) => {
    const anyReq = req as unknown as { body?: unknown; _body?: boolean };
    if (anyReq.body !== undefined && anyReq._body === undefined) {
      anyReq._body = true;
    }
    next();
  });
  app.use(express.json({ limit: '4mb' }));

  // Demo LAN Wi-Fi / Cloud Network Info (for zero-config Mobile Auto-Scan QRs)
  app.get('/api/demo/network-info', (req, res) => {
    const protoHeader = (req.headers['x-forwarded-proto'] as string | undefined) || req.protocol || 'http';
    const proto = protoHeader.split(',')[0].trim();
    const hostHeader = (req.headers['x-forwarded-host'] as string | undefined) || req.get('host') || '';
    const host = hostHeader.split(',')[0].trim();
    const reqOrigin = host ? `${proto}://${host}` : undefined;
    res.json(getLanNetworkInfo(port, reqOrigin));
  });

  // Demo Instant Auto-Login + Auto-Hazri (Guest / Waiter / Chef / Owner)
  app.post('/api/demo/auto-login', (req, res) => {
    const { mode, staffId } = req.body || {};
    const result = store.demoAutoAuthenticate(
      typeof mode === 'string' ? mode : undefined,
      typeof staffId === 'string' ? staffId : undefined
    );
    if (!result.ok) {
      res.status(404).json({ error: result.error });
      return;
    }
    if (result.dutyActivated) {
      broadcastState('attendance:updated', { staffId: result.staff.id, action: 'in' });
    }
    res.json({
      ok: true,
      token: result.token,
      staff: result.staff,
      dutyActivated: result.dutyActivated,
      state: store.getScopedStateForStaff(result.staff.id),
    });
  });

  // Demo Data Reset (restore clean demo state between presentations)
  app.post('/api/demo/reset', (_req, res) => {
    const freshState = store.resetDemoState();
    broadcastState('demo:reset', {});
    res.json({ ok: true, state: freshState });
  });

  // Scoped state endpoint (Guest-safe when unauthenticated; role-scoped when authenticated)
  app.get('/api/state', (req, res) => {
    const auth = extractBearerVerified(req);
    if (auth) {
      res.json(store.getScopedStateForStaff(auth.staffId));
      return;
    }
    res.json(store.getGuestSafeState());
  });

  // Modular feature route groups
  registerAuthAndStaffRoutes(app, broadcastState);
  registerFloorKdsMenuRoutes(app, broadcastState);
  registerInventoryRoutes(app, broadcastState);
  registerFinanceCrmRoutes(app, broadcastState);
  registerGuestRoutes(app, broadcastState);

  return app;
}
