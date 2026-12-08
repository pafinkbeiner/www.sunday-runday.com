'use strict';

const menuButton = document.querySelector('.menu-toggle');
const mobileNav = document.querySelector('#mobile-nav');
function closeMenu() {
  mobileNav.hidden = true;
  menuButton.setAttribute('aria-expanded', 'false');
  menuButton.setAttribute('aria-label', 'Menü öffnen');
}
menuButton.addEventListener('click', () => {
  const willOpen = mobileNav.hidden;
  mobileNav.hidden = !willOpen;
  menuButton.setAttribute('aria-expanded', String(willOpen));
  menuButton.setAttribute('aria-label', willOpen ? 'Menü schließen' : 'Menü öffnen');
});
mobileNav.addEventListener('click', event => {
  if (event.target.closest('a')) closeMenu();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !mobileNav.hidden) {
    closeMenu();
    menuButton.focus();
  }
});
window.matchMedia('(min-width: 761px)').addEventListener('change', event => {
  if (event.matches) closeMenu();
});

// Use the club's local date, even when the visitor is in another time zone.
function getNextSunday(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit'
  }).formatToParts(now);
  const value = type => Number(parts.find(part => part.type === type).value);
  const date = new Date(Date.UTC(value('year'), value('month') - 1, value('day')));
  date.setUTCDate(date.getUTCDate() + (7 - date.getUTCDay()) % 7);
  return date;
}
const dateFormatter = new Intl.DateTimeFormat('de-DE', {
  day: 'numeric', month: 'long', timeZone: 'UTC'
});
function refreshDate() {
  document.querySelector('#next-sunday').textContent = dateFormatter.format(getNextSunday());
  document.querySelector('#year').textContent = new Intl.DateTimeFormat('de-DE', {
    year: 'numeric', timeZone: 'Europe/Berlin'
  }).format(new Date());
}
refreshDate();
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) refreshDate();
});

// Sobald die Startzeit feststeht, hier eintragen (z. B. '09:30'). Dann erzeugt
// der Button einen wöchentlichen Termin mit Uhrzeit statt eines einzelnen
// ganztägigen Platzhalters.
const RUN = { startTime: null, durationMinutes: 90 };

const BERLIN_TIMEZONE = [
  'BEGIN:VTIMEZONE', 'TZID:Europe/Berlin',
  'BEGIN:DAYLIGHT', 'TZOFFSETFROM:+0100', 'TZOFFSETTO:+0200', 'TZNAME:CEST',
  'DTSTART:19700329T020000', 'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU', 'END:DAYLIGHT',
  'BEGIN:STANDARD', 'TZOFFSETFROM:+0200', 'TZOFFSETTO:+0100', 'TZNAME:CET',
  'DTSTART:19701025T030000', 'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU', 'END:STANDARD',
  'END:VTIMEZONE'
];

// iCalendar text values: escape special characters, fold lines at 75 octets.
const icsText = value => value.replace(/[\;,]/g, match => `\\${match}`).replace(/\n/g, '\\n');
const encoder = new TextEncoder();
function foldLine(line) {
  let folded = '', size = 0;
  for (const char of line) {
    const length = encoder.encode(char).length;
    if (size + length > 75) {
      folded += '\r\n ';
      size = 1;
    }
    folded += char;
    size += length;
  }
  return folded;
}

function buildCalendar(date) {
  const calendarDate = value => value.toISOString().slice(0, 10).replaceAll('-', '');
  const localDateTime = value => value.toISOString().slice(0, 19).replaceAll('-', '').replaceAll(':', '');
  const stamp = new Date().toISOString().replaceAll('-', '').replaceAll(':', '').replace(/\.\d{3}/, '');
  const common = [`DTSTAMP:${stamp}`, `LOCATION:${icsText('Nagoldtalsperre, Seewald')}`];
  let event;

  if (RUN.startTime) {
    // Wall-clock time in Berlin, computed as if it were UTC and written with TZID.
    const [hours, minutes] = RUN.startTime.split(':').map(Number);
    const start = new Date(date);
    start.setUTCHours(hours, minutes, 0, 0);
    const end = new Date(start.getTime() + RUN.durationMinutes * 60000);
    event = [
      'UID:sunday-runday-sonntagslauf@sunday-runday.com', ...common,
      `DTSTART;TZID=Europe/Berlin:${localDateTime(start)}`,
      `DTEND;TZID=Europe/Berlin:${localDateTime(end)}`,
      'RRULE:FREQ=WEEKLY;BYDAY=SU',
      `SUMMARY:${icsText('Sunday Runday – Sonntagslauf')}`,
      `DESCRIPTION:${icsText('Gemeinsamer Lauf an der Nagoldtalsperre. Aktuelle Infos: https://www.sunday-runday.com/')}`,
      'URL:https://www.sunday-runday.com/', 'STATUS:CONFIRMED', 'TRANSP:OPAQUE'
    ];
  } else {
    const end = new Date(date);
    end.setUTCDate(end.getUTCDate() + 1);
    event = [
      `UID:sunday-runday-${calendarDate(date)}@sunday-runday.com`, ...common,
      `DTSTART;VALUE=DATE:${calendarDate(date)}`, `DTEND;VALUE=DATE:${calendarDate(end)}`,
      `SUMMARY:${icsText('Sunday Runday – Sonntag vormerken')}`,
      `DESCRIPTION:${icsText('Sonntag zum Mitlaufen vormerken. Uhrzeit und genauer Treffpunkt folgen auf www.sunday-runday.com. Bitte vor dem Lauf dort die aktuellen Angaben ansehen.')}`,
      'STATUS:TENTATIVE', 'TRANSP:TRANSPARENT'
    ];
  }

  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Sunday Runday//Sonntagslauf//DE', 'CALSCALE:GREGORIAN',
    ...(RUN.startTime ? BERLIN_TIMEZONE : []),
    'BEGIN:VEVENT', ...event, 'END:VEVENT', 'END:VCALENDAR', ''
  ].map(foldLine).join('\r\n');
}

document.querySelector('#calendar-button').addEventListener('click', () => {
  const date = getNextSunday();
  const url = URL.createObjectURL(new Blob([buildCalendar(date)], { type: 'text/calendar;charset=utf-8' }));
  const download = document.createElement('a');
  download.href = url;
  download.download = RUN.startTime ? 'sunday-runday.ics' : `sunday-runday-${date.toISOString().slice(0, 10)}.ics`;
  document.body.append(download);
  download.click();
  download.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  document.querySelector('#calendar-status').textContent = RUN.startTime
    ? 'Kalenderdatei erstellt. Öffne sie in deiner Kalender-App, dann steht der Lauf jeden Sonntag drin.'
    : 'Kalenderdatei erstellt. Öffne sie in deiner Kalender-App, um den Sonntag vorzumerken.';
});
