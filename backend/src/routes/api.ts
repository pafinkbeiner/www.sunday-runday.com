import { createHash, timingSafeEqual } from 'node:crypto';
import express, { type RequestHandler, type Router } from 'express';
import type { Database } from '../db.ts';
import { divisionSource, type Division } from '../divisions.ts';
import { addDays, isSunday, isValidDate, localIso, nextSunday, today } from '../sundays.ts';
import { weatherService } from '../weather.ts';

interface ApiOptions {
  db: Database;
  staticDir: string;
  adminToken: string | null;
}

type RunStatus = 'findet-statt' | 'faellt-aus';
const STATUSES: readonly RunStatus[] = ['findet-statt', 'faellt-aus'];
const NOTE_MAX = 200;

interface Run {
  date: string;
  start: string | null;
  end: string | null;
  status: RunStatus;
  note: string | null;
}

const sha256 = (value: string) => createHash('sha256').update(value).digest();

// Everything under /api. The Garmin integration will live here later, e.g.
// the OAuth callback for connecting an account and the endpoint Garmin calls
// when a member uploads a new activity.
export function apiRouter({ db, staticDir, adminToken }: ApiOptions): Router {
  const router = express.Router();
  router.use(express.json({ limit: '1mb' }));

  const divisions = divisionSource(staticDir);
  const findDivision = (id: unknown): Division | undefined => divisions().find(item => item.id === id);
  const weather = weatherService();

  const selectStatus = db.prepare('SELECT date, status, note FROM run_status WHERE division = ? AND date BETWEEN ? AND ?');
  const upsertStatus = db.prepare(`
    INSERT INTO run_status (division, date, status, note) VALUES (?, ?, ?, ?)
    ON CONFLICT (division, date) DO UPDATE SET status = excluded.status, note = excluded.note, updated_at = datetime('now')
  `);
  const deleteStatus = db.prepare('DELETE FROM run_status WHERE division = ? AND date = ?');

  // The next `weeks` Sundays of a division. A Sunday without an entry takes place.
  function upcomingRuns(division: Division, weeks: number): Run[] {
    if (division.status !== 'aktiv') return [];
    const first = nextSunday(division);
    const last = addDays(first, 7 * (weeks - 1));
    const stored = new Map(
      (selectStatus.all(division.id, first, last) as { date: string; status: RunStatus; note: string | null }[])
        .map(row => [row.date, row])
    );
    return Array.from({ length: weeks }, (_, week) => {
      const date = addDays(first, 7 * week);
      const row = stored.get(date);
      return {
        date,
        start: division.startTime ? localIso(date, division.startTime) : null,
        end: division.startTime ? localIso(date, division.startTime, division.durationMinutes) : null,
        status: row?.status ?? 'findet-statt',
        note: row?.note ?? null
      };
    });
  }

  // For the Docker health check: the server answers and the database is reachable.
  router.get('/health', (_req, res) => {
    db.prepare('SELECT 1').get();
    res.set('Cache-Control', 'no-store').json({ status: 'ok' });
  });

  // Whether the coming Sunday runs take place, for every division.
  router.get('/runs', (req, res) => {
    const weeks = Math.min(Math.max(Number.parseInt(String(req.query.weeks ?? '4'), 10) || 4, 1), 12);
    res.set('Cache-Control', 'no-cache').json({
      divisions: divisions().map(division => ({ id: division.id, runs: upcomingRuns(division, weeks) }))
    });
  });

  // Weather at the start of the next run of a division.
  router.get('/weather/:division', async (req, res) => {
    const division = findDivision(req.params.division);
    if (!division) {
      res.status(404).json({ error: 'unknown_division' });
      return;
    }
    let forecast = null;
    if (division.status === 'aktiv' && division.latitude !== null && division.longitude !== null) {
      forecast = await weather(division.latitude, division.longitude, nextSunday(division), division.startTime ?? '10:00');
    }
    res.set('Cache-Control', 'public, max-age=600').json({ forecast });
  });

  // ---- Admin (admin.html) -------------------------------------------------

  const requireAdmin: RequestHandler = (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    if (!adminToken) {
      res.status(503).json({ error: 'admin_disabled' });
      return;
    }
    const header = req.get('authorization') ?? '';
    const given = header.startsWith('Bearer ') ? header.slice(7) : '';
    // Comparing hashes keeps the comparison constant-time regardless of length.
    if (!given || !timingSafeEqual(sha256(given), sha256(adminToken))) {
      res.status(401).json({ error: 'unauthorized' });
      return;
    }
    next();
  };

  router.get('/admin/check', requireAdmin, (_req, res) => {
    res.status(204).end();
  });

  // Sets whether a run takes place. "findet-statt" without a note is the
  // default, so the entry is then removed.
  router.put('/admin/runs/:division/:date', requireAdmin, (req, res) => {
    const division = findDivision(req.params.division);
    const date = String(req.params.date);
    const body = (req.body ?? {}) as { status?: unknown; note?: unknown };
    const status = body.status as RunStatus;
    const note = typeof body.note === 'string' ? body.note.trim().replace(/\s+/g, ' ') : '';

    if (!division) {
      res.status(404).json({ error: 'unknown_division' });
      return;
    }
    if (!isValidDate(date) || !isSunday(date) || date < today() || date > addDays(today(), 366)) {
      res.status(400).json({ error: 'invalid_date', message: 'Bitte einen kommenden Sonntag wählen.' });
      return;
    }
    if (!STATUSES.includes(status)) {
      res.status(400).json({ error: 'invalid_status' });
      return;
    }
    if (note.length > NOTE_MAX) {
      res.status(400).json({ error: 'note_too_long', message: `Der Hinweis darf höchstens ${NOTE_MAX} Zeichen haben.` });
      return;
    }

    if (status === 'findet-statt' && !note) deleteStatus.run(division.id, date);
    else upsertStatus.run(division.id, date, status, note || null);
    res.json({ division: division.id, date, status, note: note || null });
  });

  router.use((_req, res) => {
    res.status(404).json({ error: 'not_found' });
  });
  return router;
}
