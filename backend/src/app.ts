import express, { type ErrorRequestHandler, type Express } from 'express';
import type { Database } from './db.ts';
import { apiRouter } from './routes/api.ts';

interface AppOptions {
  staticDir: string;
  db: Database;
  adminToken: string | null;
}

export function createApp({ staticDir, db, adminToken }: AppOptions): Express {
  const app = express();
  app.disable('x-powered-by');
  // Caddy terminates HTTPS in front of us and talks to us over the Docker network.
  app.set('trust proxy', 'loopback, uniquelocal');

  // Privacy: there is deliberately no request logging. Visitor IPs and
  // requested URLs are never written anywhere (see datenschutz.html, point 3).

  app.use('/api', apiRouter({ db, staticDir, adminToken }));

  // The website, served like nginx did before: index.html for folders, 404 otherwise.
  app.use(express.static(staticDir, { index: 'index.html', dotfiles: 'ignore' }));

  app.use((_req, res) => {
    res.status(404).type('text/plain').send('Seite nicht gefunden.');
  });

  // Only real server errors are logged, never client errors such as malformed URLs.
  const onError: ErrorRequestHandler = (error, _req, res, next) => {
    const status = Number(error?.status ?? error?.statusCode) || 500;
    if (status >= 500) console.error(error);
    if (res.headersSent) return next(error);
    res.status(status).type('text/plain').send(status >= 500 ? 'Interner Fehler.' : 'Ungültige Anfrage.');
  };
  app.use(onError);

  return app;
}
