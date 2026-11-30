import type { Request, Response } from 'express';
import { createRestaurantApp } from './app';
import { store } from './store';

if (!process.env.VERCEL && (process.env.VERCEL_ENV || process.env.NOW_REGION)) {
  process.env.VERCEL = '1';
}

const app = createRestaurantApp(() => {
  // Vercel Serverless functions do not hold persistent WebSockets;
  // connected clients sync automatically via smart cloud polling.
});

function sendRawJson(res: Response, statusCode: number, payload: unknown): void {
  if (res.headersSent) return;
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(payload));
}

export default async function handler(req: Request, res: Response): Promise<void> {
  try {
    // Reconstruct original /api/... path from vercel.json rewrite /api/index?__vpath=$1
    const parsed = new URL(req.url || '/api', 'http://localhost');
    const vpath = parsed.searchParams.get('__vpath');
    if (vpath !== null) {
      parsed.searchParams.delete('__vpath');
      const cleanSub = vpath.replace(/^\/+/, '');
      const qs = parsed.searchParams.toString();
      req.url = `/api/${cleanSub}${qs ? `?${qs}` : ''}`;
    } else if (!parsed.pathname.startsWith('/api')) {
      req.url = `/api${parsed.pathname}${parsed.search}`;
    }

    // Pull latest shared state from Upstash Redis / Vercel KV (when configured)
    await store.syncFromCloud();

    const isMutation = Boolean(
      req.method && !['GET', 'HEAD', 'OPTIONS'].includes(req.method.toUpperCase())
    );

    if (isMutation) {
      const origEnd = res.end.bind(res);
      let flushed = false;
      const ensureFlushed = async () => {
        if (!flushed) {
          flushed = true;
          await store.flushToCloud();
        }
      };

      res.end = ((...args: unknown[]) => {
        ensureFlushed()
          .catch((err) => {
            console.error('Vercel cloud state flush error:', err);
          })
          .finally(() => {
            (origEnd as (...a: unknown[]) => unknown)(...args);
          });
        return res;
      }) as typeof res.end;
    }

    await new Promise<void>((resolve) => {
      res.once('finish', resolve);
      res.once('close', resolve);
      app(req, res, (err?: unknown) => {
        if (err) {
          console.error('Vercel Express handler error:', err);
          sendRawJson(res, 500, { error: 'Internal server error' });
          resolve();
        } else if (!res.headersSent) {
          sendRawJson(res, 404, { error: 'API route not found' });
          resolve();
        }
      });
    });
  } catch (err) {
    console.error('Vercel API bootstrap error:', err);
    sendRawJson(res, 500, { error: 'Server initialization error' });
  }
}
