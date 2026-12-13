import express, { type Router } from 'express';
import type { Database } from '../db.ts';

// Everything under /api. The Garmin integration will live here later, e.g.
// the OAuth callback for connecting an account and the endpoint Garmin calls
// when a member uploads a new activity.
export function apiRouter({ db }: { db: Database }): Router {
  const router = express.Router();
  router.use(express.json({ limit: '1mb' }));

  // For the Docker health check: the server answers and the database is reachable.
  router.get('/health', (_req, res) => {
    db.prepare('SELECT 1').get();
    res.set('Cache-Control', 'no-store').json({ status: 'ok' });
  });

  router.use((_req, res) => {
    res.status(404).json({ error: 'not_found' });
  });
  return router;
}
