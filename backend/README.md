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
| `ADMIN_TOKEN`   | keiner (Admin-Seite gesperrt)    | Passwort für `admin.html`, mindestens 24 Zeichen |

## Aufbau

- `src/server.ts`: Start und sauberes Herunterfahren
- `src/app.ts`: Express-App, liefert die Website aus
- `src/routes/api.ts`: alles unter `/api`, z. B. `/api/health`; hier kommt später Garmin dazu
- `src/db.ts`: SQLite über das in Node eingebaute `node:sqlite`, mit Migrationen
- `src/config.ts`: Einstellungen
- `src/divisions.ts`: liest die Divisions aus `website/divisions.js`, damit sie nur an einer Stelle stehen
- `src/sundays.ts`: Datum des nächsten Laufs, Zeitzone Europe/Berlin
- `src/weather.ts`: Wettervorhersage von Open-Meteo, zwischengespeichert

## Findet der Lauf statt?

Ohne Eintrag findet jeder Sonntagslauf statt. Absagen trägst du auf `/admin.html` ein. Dafür braucht der Server ein `ADMIN_TOKEN`. Auf dem Server steht es in der Datei `.env` neben `compose.yml`:

```sh
echo "ADMIN_TOKEN=$(openssl rand -base64 32)" >> .env
docker compose up -d
```

Die Startseite holt den Status über `GET /api/runs` und das Wetter über `GET /api/weather/:division`. Daraus baut sie auch die Lauftermine als strukturierte Daten (schema.org `Event`) für Google, bei einer Absage mit `EventCancelled`.

Neue Tabellen kommen als neuer Eintrag in die Liste `migrations` in `src/db.ts`. Bestehende Einträge nie ändern, nur neue anhängen.

## Datenschutz

Das Backend protokolliert bewusst keine Zugriffe, also keine IP-Adressen und keine aufgerufenen Seiten. Ins Log kommen nur echte Serverfehler. So steht es auch in der Datenschutzerklärung (Punkt 3). Bitte keine Logging-Middleware wie `morgan` einbauen, ohne die Datenschutzerklärung anzupassen.

## Docker

`compose.yml` im Hauptordner baut das Image aus `backend/Dockerfile`. Das Image enthält Backend und Website. Die Datenbank liegt im Volume `sunday-runday-data`. Nach Änderungen an Website oder Backend muss das Image neu gebaut werden; `update.sh` macht das mit `docker compose up -d --build`.
