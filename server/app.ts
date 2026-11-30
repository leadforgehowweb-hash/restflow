import express, { Express } from 'express';
import { BroadcastFn, extractBearerVerified } from './middleware/auth';
import { registerAuthAndStaffRoutes } from './routes/authRoutes';
import { registerFinanceCrmRoutes } from './routes/financeRoutes';
import { registerFloorKdsMenuRoutes } from './routes/floorKdsRoutes';
import { registerGuestRoutes } from './routes/guestRoutes';
import { registerInventoryRoutes } from './routes/inventoryRoutes';
import { store } from './store';

export function createRestaurantApp(broadcastState: BroadcastFn): Express {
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
