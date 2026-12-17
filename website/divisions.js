'use strict';

// Alle Divisions von Sunday Runday.
//
// Eine neue Division = ein neuer Eintrag in dieser Liste. Die Startseite baut
// daraus die Auswahl, den Abschnitt „Unser Sonntagslauf“, den Kalendereintrag
// und die passenden Antworten unter „Gut zu wissen“. Die erste Division ist die
// Standardansicht. Ihre Angaben stehen zusätzlich fest in index.html, damit die
// Seite auch ohne JavaScript etwas Sinnvolles zeigt. Ändern sich dort Ort oder
// Texte, bitte auch index.html anpassen.
//
// Auch das Backend liest diese Datei (für Wetter, Lauftermine und Absagen).
// Fällt ein Lauf aus, gehört das nicht hierher: Das trägst du auf
// www.sunday-runday.com/admin.html ein, ganz ohne neues Deployment.
//
// Felder:
//   id               kurz, nur Kleinbuchstaben und Bindestriche; steht in der Adresse
//                    (www.sunday-runday.com/?division=erzgrube)
//   name             Name der Division
//   status           'aktiv' oder 'im-aufbau'
//   town             Ort, z. B. 'Seewald'
//   region           mit Präposition, z. B. 'im Schwarzwald' oder 'am Bodensee'
//   spot             kurzer Name des Laufreviers, z. B. 'Nagoldtalsperre'
//   spotPhrase       derselbe Name mit Präposition, z. B. 'an der Nagoldtalsperre'
//   mapQuery         Suchbegriff für den Google-Maps-Link
//   postalCode       Postleitzahl des Orts, für die Angaben an Suchmaschinen
//   latitude         Breitengrad des Laufreviers, für die Wettervorhersage (ungefähr reicht)
//   longitude        Längengrad des Laufreviers, für die Wettervorhersage
//   startTime        Startzeit als 'HH:MM' oder null, solange sie noch nicht feststeht
//   durationMinutes  ungefähre Dauer, für den Kalendereintrag
//   meetingPoint     genauer Treffpunkt oder null
//   route            Strecke und Tempo in einem Satz oder null
//   heading          Überschrift und Untertitel des Abschnitts „Unser Sonntagslauf“;
//                    '\n' bricht die Zeile um
window.SUNDAY_RUNDAY_DIVISIONS = [
  {
    id: 'erzgrube',
    name: 'Erzgrube',
    status: 'aktiv',
    town: 'Seewald',
    region: 'im Schwarzwald',
    spot: 'Nagoldtalsperre',
    spotPhrase: 'an der Nagoldtalsperre',
    mapQuery: 'Nagoldtalsperre Seewald',
    postalCode: '72297',
    latitude: 48.5477,
    longitude: 8.4730,
    startTime: '10:00',
    durationMinutes: 90,
    meetingPoint: 'Parkplatz P3',
    route: null,
    heading: {
      title: 'Ein See. Eine Runde.',
      serif: 'Viele gute Gründe.',
      text: 'Waldluft statt Wochenstress.\nHier sind wir zu Hause.'
    }
  }

  // Vorlage für die nächste Division (Komma nach der schließenden Klammer oben nicht vergessen):
  // {
  //   id: 'musterstadt',
  //   name: 'Musterstadt',
  //   status: 'im-aufbau',
  //   town: 'Musterstadt',
  //   region: 'am Musterfluss',
  //   spot: 'Stadtpark',
  //   spotPhrase: 'im Stadtpark',
  //   mapQuery: 'Stadtpark Musterstadt',
  //   postalCode: '12345',
  //   latitude: 48.0,
  //   longitude: 8.0,
  //   startTime: '09:30',
  //   durationMinutes: 75,
  //   meetingPoint: 'Haupteingang am Parkplatz',
  //   route: 'Rund 7 km auf festen Wegen, wir laufen im Tempo der Gruppe.',
  //   heading: { title: 'Ein Park. Eine Runde.', serif: 'Jeden Sonntag.', text: 'Mitten in der Stadt.\nUnd trotzdem draußen.' }
  // }
];
