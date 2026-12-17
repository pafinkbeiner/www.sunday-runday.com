import { readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

// The divisions are maintained in one place: website/divisions.js, which the
// browser loads as a plain script. The backend runs that same file in an
// empty sandbox and reads the list from it, so nothing is duplicated.

export interface Division {
  id: string;
  name: string;
  status: 'aktiv' | 'im-aufbau';
  town: string;
  region: string;
  spot: string;
  spotPhrase: string;
  startTime: string | null;
  durationMinutes: number;
  meetingPoint: string | null;
  latitude: number | null;
  longitude: number | null;
}

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const ID = /^[a-z0-9-]+$/;

function text(item: Record<string, unknown>, key: string): string {
  const value = item[key];
  if (typeof value !== 'string' || value === '') throw new Error(`divisions.js: "${key}" fehlt bei ${String(item.id)}`);
  return value;
}

function optionalText(item: Record<string, unknown>, key: string): string | null {
  const value = item[key];
  if (value === null || value === undefined) return null;
  if (typeof value !== 'string') throw new Error(`divisions.js: "${key}" muss Text oder null sein bei ${String(item.id)}`);
  return value;
}

function optionalNumber(item: Record<string, unknown>, key: string, min: number, max: number): number | null {
  const value = item[key];
  if (value === null || value === undefined) return null;
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) {
    throw new Error(`divisions.js: "${key}" ist ungültig bei ${String(item.id)}`);
  }
  return value;
}

function parse(code: string, filename: string): Division[] {
  const sandbox = { window: {} as Record<string, unknown> };
  vm.runInNewContext(code, sandbox, { filename, timeout: 1000 });
  const list = sandbox.window.SUNDAY_RUNDAY_DIVISIONS;
  if (!Array.isArray(list)) throw new Error('divisions.js: SUNDAY_RUNDAY_DIVISIONS fehlt');

  return list.map((raw: Record<string, unknown>) => {
    const id = text(raw, 'id');
    if (!ID.test(id)) throw new Error(`divisions.js: ungültige id ${id}`);
    const status = text(raw, 'status');
    if (status !== 'aktiv' && status !== 'im-aufbau') throw new Error(`divisions.js: ungültiger status bei ${id}`);
    const startTime = optionalText(raw, 'startTime');
    if (startTime !== null && !TIME.test(startTime)) throw new Error(`divisions.js: ungültige startTime bei ${id}`);
    return {
      id,
      name: text(raw, 'name'),
      status,
      town: text(raw, 'town'),
      region: text(raw, 'region'),
      spot: text(raw, 'spot'),
      spotPhrase: text(raw, 'spotPhrase'),
      startTime,
      durationMinutes: optionalNumber(raw, 'durationMinutes', 1, 24 * 60) ?? 90,
      meetingPoint: optionalText(raw, 'meetingPoint'),
      latitude: optionalNumber(raw, 'latitude', -90, 90),
      longitude: optionalNumber(raw, 'longitude', -180, 180)
    };
  });
}

// Reads the file again whenever it changes, so edits show up without a restart.
export function divisionSource(staticDir: string): () => Division[] {
  const file = path.join(staticDir, 'divisions.js');
  let cached: Division[] = [];
  let cachedMtime = -1;
  return () => {
    const mtime = statSync(file).mtimeMs;
    if (mtime !== cachedMtime) {
      cached = parse(readFileSync(file, 'utf8'), file);
      cachedMtime = mtime;
    }
    return cached;
  };
}
