import express from 'express';
import http from 'http';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { WebSocket, WebSocketServer } from 'ws';
import { createRestaurantApp, getLanNetworkInfo } from './server/app';
import { store, verifyStaffToken } from './server/store';

const PORT = Number(process.env.PORT || 3000);

async function startServer() {
  let wss: WebSocketServer;
  const wsStaffMap = new Map<WebSocket, { staffId: string; deviceId: string | null } | null>();

  function broadcastState(eventType: string, meta?: Record<string, unknown>) {
    if (!wss) return;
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

  const app = createRestaurantApp(broadcastState, PORT);
  const server = http.createServer(app);
  wss = new WebSocketServer({ server, path: '/ws' });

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
    const netInfo = getLanNetworkInfo(PORT);
    console.log('');
    console.log('==============================================================');
    console.log('  HOWWEB LABS — PORTABLE USB DEMO EDITION');
    console.log('==============================================================');
    console.log(`  Laptop / PC Browser : http://localhost:${PORT}`);
    console.log(`  Mobile Wi-Fi Scan   : ${netInfo.preferredOrigin}`);
    console.log(`  Guest QR Example    : ${netInfo.preferredOrigin}/?mode=guest&table=T7`);
    console.log(`  Waiter QR Example   : ${netInfo.preferredOrigin}/?mode=waiter&waiterId=st-waiter`);
    console.log(`  Chef QR Example     : ${netInfo.preferredOrigin}/?mode=chef&chefId=st-chef`);
    console.log('==============================================================');
    console.log('');
  });
}

startServer();
