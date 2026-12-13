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

export const config = {
  port: port(process.env.PORT, 3000),
  host: process.env.HOST || '0.0.0.0',
  // The static website (index.html, styles.css, …).
  staticDir: path.resolve(process.env.STATIC_DIR || path.join(backendRoot, '..', 'website')),
  // SQLite file. In Docker it lives in the volume mounted at /app/data.
  databasePath: path.resolve(process.env.DATABASE_PATH || path.join(backendRoot, 'data', 'sunday-runday.db'))
};
