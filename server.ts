import express from 'express';
import http from 'http';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { WebSocket, WebSocketServer } from 'ws';
import { store, verifyStaffToken } from './server/store';
import { extractBearerVerified } from './server/middleware/auth';
import { registerAuthAndStaffRoutes } from './server/routes/authRoutes';
import { registerFloorKdsMenuRoutes } from './server/routes/floorKdsRoutes';
import { registerInventoryRoutes } from './server/routes/inventoryRoutes';
import { registerFinanceCrmRoutes } from './server/routes/financeRoutes';
import { registerGuestRoutes } from './server/routes/guestRoutes';

const PORT = Number(process.env.PORT || 3000);

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '4mb' }));

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });
  const wsStaffMap = new Map<WebSocket, { staffId: string; deviceId: string | null } | null>();

  function broadcastState(eventType: string, meta?: Record<string, unknown>) {
    wss.clients.forEach((client) => {
      if (client.readyState !== WebSocket.OPEN) return;
      const auth = wsStaffMap.get(client);
      let scopedState = store.getGuestSafeState();
      if (auth) {
        if (auth.deviceId && store.isDeviceRevoked(auth.deviceId)) {
          wsStaffMap.set(client, null);
          client.send(
            JSON.stringify({
              type: 'device:revoked',
              meta: { deviceId: auth.deviceId },
              state: scopedState,
            })
          );
          return;
        }
        scopedState = store.getScopedStateForStaff(auth.staffId);
      }
      client.send(
        JSON.stringify({
          type: eventType,
          meta: meta || {},
          state: scopedState,
        })
      );
    });
  }

  wss.on('connection', (ws) => {
    wsStaffMap.set(ws, null);
    ws.send(
      JSON.stringify({
        type: 'state:init',
        state: store.getGuestSafeState(),
      })
    );

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(String(raw));
        if (msg?.type === 'auth') {
          if (!msg.token) {
            wsStaffMap.set(ws, null);
            ws.send(JSON.stringify({ type: 'state:init', state: store.getGuestSafeState() }));
            return;
          }
          const verified = verifyStaffToken(String(msg.token));
          if (verified && !store.isDeviceRevoked(verified.deviceId)) {
            const member = store.getStaffById(verified.staffId);
            if (member) {
              wsStaffMap.set(ws, { staffId: member.id, deviceId: verified.deviceId });
              ws.send(
                JSON.stringify({
                  type: 'state:init',
                  state: store.getScopedStateForStaff(member.id),
                })
              );
              return;
            }
          }
          wsStaffMap.set(ws, null);
        }
      } catch {
        // ignore malformed WS client messages
      }
    });

    ws.on('close', () => {
      wsStaffMap.delete(ws);
    });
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

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Howweb Labs Restaurant OS running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
