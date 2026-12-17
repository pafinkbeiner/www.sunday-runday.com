import path from 'node:path';
import { fileURLToPath } from 'node:url';

// The backend folder, both when running src/*.ts and when running dist/*.js.
const backendRoot = fileURLToPath(new URL('..', import.meta.url));

function port(value: string | undefined, fallback: number): number {
  if (value === undefined || value === '') return fallback;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 0 || parsed > 65535) {
    throw new Error(`Ungültiger PORT: ${value}`);
  }
  return parsed;
}

// Password for admin.html, where runs are cancelled. Without one (or with one
// that is too short to be safe) the admin functions are switched off.
function adminToken(value: string | undefined): string | null {
  if (!value) return null;
  if (value.length < 24) {
    console.warn('ADMIN_TOKEN ist kürzer als 24 Zeichen und wird ignoriert. Die Admin-Seite bleibt gesperrt.');
    return null;
  }
  return value;
}

export const config = {
  adminToken: adminToken(process.env.ADMIN_TOKEN),
  port: port(process.env.PORT, 3000),
  host: process.env.HOST || '0.0.0.0',
  // The static website (index.html, styles.css, …).
  staticDir: path.resolve(process.env.STATIC_DIR || path.join(backendRoot, '..', 'website')),
  // SQLite file. In Docker it lives in the volume mounted at /app/data.
  databasePath: path.resolve(process.env.DATABASE_PATH || path.join(backendRoot, 'data', 'sunday-runday.db'))
};
