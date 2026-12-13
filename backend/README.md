# Sunday Runday Backend

Node.js (≥ 26) mit Express und TypeScript. Das Backend liefert die Website aus `../website` aus und ist die Grundlage für die spätere Garmin-Anbindung.

## Lokal starten

```sh
cd backend
npm install
npm run dev        # http://localhost:3000, startet bei Änderungen neu
```

Node führt die `.ts`-Dateien im Entwicklungsmodus direkt aus. Einen Build braucht es erst für den Betrieb:

```sh
npm run typecheck  # Typen prüfen
npm run build      # nach dist/ übersetzen
npm start          # dist/server.js starten
```

## Einstellungen

Über Umgebungsvariablen, lokal optional in einer Datei `backend/.env`:

| Variable        | Standard                         | Zweck                    |
| --------------- | -------------------------------- | ------------------------ |
| `PORT`          | `3000` (im Docker-Image `80`)    | Port des Servers         |
| `HOST`          | `0.0.0.0`                        | Adresse des Servers      |
| `STATIC_DIR`    | `../website`                     | Ordner der Website       |
| `DATABASE_PATH` | `data/sunday-runday.db`          | SQLite-Datei             |

## Aufbau

- `src/server.ts`: Start und sauberes Herunterfahren
- `src/app.ts`: Express-App, liefert die Website aus
- `src/routes/api.ts`: alles unter `/api`, z. B. `/api/health`; hier kommt später Garmin dazu
- `src/db.ts`: SQLite über das in Node eingebaute `node:sqlite`, mit Migrationen
- `src/config.ts`: Einstellungen

Neue Tabellen kommen als neuer Eintrag in die Liste `migrations` in `src/db.ts`. Bestehende Einträge nie ändern, nur neue anhängen.

## Datenschutz

Das Backend protokolliert bewusst keine Zugriffe, also keine IP-Adressen und keine aufgerufenen Seiten. Ins Log kommen nur echte Serverfehler. So steht es auch in der Datenschutzerklärung (Punkt 3). Bitte keine Logging-Middleware wie `morgan` einbauen, ohne die Datenschutzerklärung anzupassen.

## Docker

`compose.yml` im Hauptordner baut das Image aus `backend/Dockerfile`. Das Image enthält Backend und Website. Die Datenbank liegt im Volume `sunday-runday-data`. Nach Änderungen an Website oder Backend muss das Image neu gebaut werden; `update.sh` macht das mit `docker compose up -d --build`.
