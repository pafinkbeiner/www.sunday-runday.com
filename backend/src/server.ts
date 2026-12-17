import { createApp } from './app.ts';
import { config } from './config.ts';
import { openDatabase } from './db.ts';

const db = openDatabase(config.databasePath);
const app = createApp({ staticDir: config.staticDir, db, adminToken: config.adminToken });

const server = app.listen(config.port, config.host, error => {
  if (error) throw error;
  console.log(`Sunday Runday läuft auf http://${config.host}:${config.port} (Website: ${config.staticDir})`);
});

// Docker stops the container with SIGTERM: finish open requests, then close the database.
function shutdown(signal: string): void {
  console.log(`${signal} erhalten, fahre herunter …`);
  server.close(() => {
    db.close();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10_000).unref();
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
