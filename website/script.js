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

// ---------------------------------------------------------------------------
// Divisions: Die Daten stehen in divisions.js. Hier wird die gewählte Division
// angezeigt. Die Auswahl steht nur in der Adresse (?division=…), damit man sie
// teilen kann; gespeichert wird nichts.
const DIVISIONS = window.SUNDAY_RUNDAY_DIVISIONS || [];
const SITE_URL = 'https://www.sunday-runday.com/';
let division = DIVISIONS[0];

const capitalize = text => text.charAt(0).toUpperCase() + text.slice(1);
const divisionUrl = item => `${SITE_URL}?division=${encodeURIComponent(item.id)}`;
const startLabel = item => item.startTime ? `${item.startTime} Uhr` : null;

// Every text on the page that depends on the division. '\n' becomes a line break.
function divisionTexts(item) {
  const time = startLabel(item);
  const meet = item.meetingPoint;
  let nextRunNote = 'Startzeit und genauer Treffpunkt folgen hier.\nSchau vor deinem ersten Lauf noch einmal vorbei.';
  let faqDetails = ' Die genaue Uhrzeit und den konkreten Treffpunkt ergänzen wir hier, sobald sie feststehen.';
  if (time && meet) {
    nextRunNote = `Start um ${time}, Treffpunkt: ${meet}.\nKomm einfach vorbei, wir freuen uns auf dich.`;
    faqDetails = ` Start ist um ${time}, Treffpunkt: ${meet}.`;
  } else if (time) {
    nextRunNote = `Start um ${time}. Der genaue Treffpunkt folgt hier.\nSchau vor deinem ersten Lauf noch einmal vorbei.`;
    faqDetails = ` Start ist um ${time}. Den konkreten Treffpunkt ergänzen wir hier, sobald er feststeht.`;
  } else if (meet) {
    nextRunNote = `Treffpunkt: ${meet}. Die Startzeit folgt hier.\nSchau vor deinem ersten Lauf noch einmal vorbei.`;
    faqDetails = ` Treffpunkt: ${meet}. Die genaue Uhrzeit ergänzen wir hier, sobald sie feststeht.`;
  }
  const others = DIVISIONS.length > 1 ? ' Die anderen Divisions findest du oben unter „Unsere Divisions“.' : '';
  return {
    heroPlace: `${item.town} ${item.region}`.toUpperCase(),
    heroFootnote: `Jeden Sonntag. ${capitalize(item.spotPhrase)}.`,
    tickerSpot: item.spot.toUpperCase(),
    headingTitle: item.heading.title,
    headingSerif: item.heading.serif,
    headingText: item.heading.text,
    mapTag: `${item.spot} · ${item.town}`.toUpperCase(),
    whenTitle: time ? `Sonntags um ${time}.` : 'Immer sonntags.',
    whenText: time ? 'Komm ein paar Minuten früher, dann starten wir gemeinsam.' : 'Die genaue Startzeit geben wir hier noch bekannt.',
    whereTitle: `${item.spot}, ${item.town}.`,
    whereText: meet ? `Treffpunkt: ${meet}.` : `Unser Laufrevier ${item.region}. Der genaue Treffpunkt folgt.`,
    nameUpper: item.name.toUpperCase(),
    placeDot: `${item.spot} · ${item.town}`,
    nextRunNote,
    faqWhere: `Die Division ${item.name} läuft jeden Sonntag ${item.spotPhrase} in ${item.town}.${faqDetails}${others}`,
    faqRoute: item.route || 'Angaben zur Strecke, Distanz und zum Tempo folgen hier. So kannst du vor deinem ersten Lauf einschätzen, ob die Runde zu dir passt.'
  };
}

function setLines(element, text) {
  const nodes = [];
  String(text).split('\n').forEach((line, index) => {
    if (index) nodes.push(document.createElement('br'));
    nodes.push(line);
  });
  element.replaceChildren(...nodes);
}

const divisionList = document.querySelector('#division-list');
const divisionSelect = document.querySelector('#division-select');
const divisionCurrent = document.querySelector('#division-current');

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function renderDivisionChoices() {
  divisionList.querySelectorAll('.division-static').forEach(item => item.remove());
  const newCard = divisionList.lastElementChild;
  DIVISIONS.forEach(item => {
    const card = el('button', 'division-card');
    card.type = 'button';
    card.dataset.division = item.id;
    const badge = el('span', 'division-badge', item.status === 'im-aufbau' ? 'Im Aufbau' : 'Aktiv');
    if (item.status === 'im-aufbau') badge.classList.add('is-building');
    const foot = el('span', 'division-foot');
    foot.append(el('span', '', `Sonntags · ${item.startTime ? `Start ${startLabel(item)}` : 'Startzeit folgt'}`), el('span', 'division-state'));
    card.append(badge, el('strong', 'division-name', item.name), el('span', 'division-place', `${item.spot} · ${item.town}`), foot);
    card.addEventListener('click', () => showDivision(item, true));
    const listItem = el('li');
    listItem.append(card);
    divisionList.insertBefore(listItem, newCard);

    divisionSelect.append(new Option(item.name, item.id));
  });
  divisionSelect.addEventListener('change', () => {
    showDivision(DIVISIONS.find(item => item.id === divisionSelect.value), true);
  });
  divisionSelect.closest('.division-picker').hidden = false;
}

function showDivision(item, chosenByVisitor) {
  division = item;
  const texts = divisionTexts(item);
  document.querySelectorAll('[data-div]').forEach(element => setLines(element, texts[element.dataset.div]));

  const mapLink = document.querySelector('#map-link');
  mapLink.href = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(item.mapQuery)}`;
  mapLink.firstChild.textContent = `${item.spot} auf der Karte ansehen `;
  document.querySelector('#ticker').setAttribute('aria-label', `Jeden Sonntag. Gemeinsam draußen. ${item.spot}. Dein Tempo.`);

  divisionSelect.value = item.id;
  divisionList.querySelectorAll('button.division-card').forEach(card => {
    const selected = card.dataset.division === item.id;
    card.classList.toggle('is-selected', selected);
    card.setAttribute('aria-pressed', String(selected));
    card.querySelector('.division-state').textContent = selected ? 'Ausgewählt' : 'Anzeigen';
  });
  if (chosenByVisitor) {
    divisionCurrent.textContent = `Du siehst jetzt die Infos der Division ${item.name}.`;
    document.querySelector('#calendar-status').textContent = '';
    const url = new URL(window.location.href);
    url.searchParams.set('division', item.id);
    history.replaceState(null, '', url);
  } else {
    divisionCurrent.textContent = `Du siehst gerade die Infos der Division ${item.name}.`;
  }
}

if (DIVISIONS.length) {
  renderDivisionChoices();
  const requested = new URLSearchParams(window.location.search).get('division');
  showDivision(DIVISIONS.find(item => item.id === requested) || DIVISIONS[0], false);
}
// ---------------------------------------------------------------------------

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
  const place = [division.meetingPoint, division.spot, division.town].filter(Boolean).join(', ');
  const common = [`DTSTAMP:${stamp}`, `LOCATION:${icsText(place)}`];
  let event;

  if (division.startTime) {
    // Wall-clock time in Berlin, computed as if it were UTC and written with TZID.
    const [hours, minutes] = division.startTime.split(':').map(Number);
    const start = new Date(date);
    start.setUTCHours(hours, minutes, 0, 0);
    const end = new Date(start.getTime() + (division.durationMinutes || 90) * 60000);
    event = [
      `UID:sunday-runday-${division.id}-sonntagslauf@sunday-runday.com`, ...common,
      `DTSTART;TZID=Europe/Berlin:${localDateTime(start)}`,
      `DTEND;TZID=Europe/Berlin:${localDateTime(end)}`,
      'RRULE:FREQ=WEEKLY;BYDAY=SU',
      `SUMMARY:${icsText(`Sunday Runday ${division.name} – Sonntagslauf`)}`,
      `DESCRIPTION:${icsText(`Gemeinsamer Lauf der Division ${division.name} ${division.spotPhrase}. Aktuelle Infos: ${divisionUrl(division)}`)}`,
      `URL:${divisionUrl(division)}`, 'STATUS:CONFIRMED', 'TRANSP:OPAQUE'
    ];
  } else {
    const end = new Date(date);
    end.setUTCDate(end.getUTCDate() + 1);
    event = [
      `UID:sunday-runday-${division.id}-${calendarDate(date)}@sunday-runday.com`, ...common,
      `DTSTART;VALUE=DATE:${calendarDate(date)}`, `DTEND;VALUE=DATE:${calendarDate(end)}`,
      `SUMMARY:${icsText(`Sunday Runday ${division.name} – Sonntag vormerken`)}`,
      `DESCRIPTION:${icsText(`Sonntag zum Mitlaufen vormerken. Uhrzeit und genauer Treffpunkt folgen auf ${divisionUrl(division)}. Bitte vor dem Lauf dort die aktuellen Angaben ansehen.`)}`,
      'STATUS:TENTATIVE', 'TRANSP:TRANSPARENT'
    ];
  }

  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Sunday Runday//Sonntagslauf//DE', 'CALSCALE:GREGORIAN',
    ...(division.startTime ? BERLIN_TIMEZONE : []),
    'BEGIN:VEVENT', ...event, 'END:VEVENT', 'END:VCALENDAR', ''
  ].map(foldLine).join('\r\n');
}

document.querySelector('#calendar-button').addEventListener('click', () => {
  const date = getNextSunday();
  const url = URL.createObjectURL(new Blob([buildCalendar(date)], { type: 'text/calendar;charset=utf-8' }));
  const download = document.createElement('a');
  download.href = url;
  download.download = division.startTime ? `sunday-runday-${division.id}.ics` : `sunday-runday-${division.id}-${date.toISOString().slice(0, 10)}.ics`;
  document.body.append(download);
  download.click();
  download.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  document.querySelector('#calendar-status').textContent = division.startTime
    ? 'Kalenderdatei erstellt. Öffne sie in deiner Kalender-App, dann steht der Lauf jeden Sonntag drin.'
    : 'Kalenderdatei erstellt. Öffne sie in deiner Kalender-App, um den Sonntag vorzumerken.';
});

// ---------------------------------------------------------------------------
// Findet der nächste Lauf statt, und wie wird das Wetter? Beides kommt von
// unserem eigenen Server (/api/runs und /api/weather/…). Das Wetter holt der
// Server bei Open-Meteo, der Browser spricht keinen fremden Dienst an. Ist der
// Server nicht erreichbar, bleibt alles ausgeblendet und die Seite zeigt die
// festen Angaben.
const runsByDivision = new Map();
const weatherByDivision = new Map();
let runsLoadedAt = 0;

const heroStatus = document.querySelector('#hero-status');
const runState = document.querySelector('#run-state');
const runWeather = document.querySelector('#run-weather');
const nextSunday = document.querySelector('#next-sunday');
const nextRunNote = document.querySelector('[data-div="nextRunNote"]');

const runDate = iso => new Date(`${iso}T00:00:00Z`);
const weekdayFormatter = new Intl.DateTimeFormat('de-DE', { weekday: 'short', day: 'numeric', month: 'long', timeZone: 'UTC' });
const berlinToday = () => new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit'
}).format(new Date());

// Line icons in the style of the rest of the page.
const CLOUD = 'M7.5 18.5h9.5a3.75 3.75 0 0 0 .4-7.48 5.5 5.5 0 0 0-10.6 1.5A3 3 0 0 0 7.5 18.5Z';
const WEATHER_ICONS = {
  sonne: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
  wolkig: `<path d="M8 4.5v1.2M3.6 9h1.2M4.9 5.9l.9.9M11.1 5.9l-.9.9M5.6 11.2A3 3 0 1 1 10.9 8"/><path d="${CLOUD}" transform="translate(1.5 1)"/>`,
  bedeckt: `<path d="${CLOUD}"/>`,
  nebel: '<path d="M4 8h16M2.5 12h13M7 16h14.5M4 20h12"/>',
  regen: `<path d="${CLOUD}" transform="translate(0 -3.5)"/><path d="M9 18.5 8 21M13 18.5 12 21M17 18.5 16 21"/>`,
  schnee: `<path d="${CLOUD}" transform="translate(0 -3.5)"/><path d="M8.5 19.5h.01M12.5 21h.01M16.5 19.5h.01M10.5 22.5h.01M14.5 22.5h.01" stroke-width="2.2"/>`,
  gewitter: `<path d="${CLOUD}" transform="translate(0 -3.5)"/><path d="m13 15.5-2.5 3.5h3L11 22.5"/>`
};

function weatherIcon(kind) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', 'ico weather-ico');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.innerHTML = WEATHER_ICONS[kind] || WEATHER_ICONS.bedeckt;
  return svg;
}

function renderWeather(run) {
  const forecast = weatherByDivision.get(division.id);
  if (!run || run.status === 'faellt-aus' || !forecast || forecast.date !== run.date) {
    runWeather.hidden = true;
    return;
  }
  const details = [`gefühlt ${forecast.apparentTemperature} °C`];
  if (forecast.precipitationProbability !== null) details.push(`Regen ${forecast.precipitationProbability} %`);
  details.push(`Wind ${forecast.windSpeed} km/h`);

  const main = el('span', 'weather-main');
  main.append(el('strong', '', `${forecast.temperature} °C`), ` ${forecast.description}`);
  const source = el('span', 'weather-source', `Vorhersage für ${forecast.time} Uhr · Daten: `);
  const link = el('a', '', 'Open-Meteo');
  link.href = 'https://open-meteo.com/';
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  source.append(link);
  const text = el('span', 'weather-text');
  text.append(main, el('span', 'weather-details', details.join(' · ')), source);
  runWeather.replaceChildren(weatherIcon(forecast.kind), text);
  runWeather.setAttribute('aria-label', `Wetter am Sonntag um ${forecast.time} Uhr: ${forecast.temperature} Grad, ${forecast.description}, ${details.join(', ')}`);
  runWeather.hidden = false;
}

function renderRunStatus() {
  const runs = runsByDivision.get(division.id) || [];
  const run = runs[0];
  if (!run) {
    heroStatus.hidden = true;
    runState.hidden = true;
    runWeather.hidden = true;
    nextSunday.classList.remove('is-cancelled');
    return;
  }

  const cancelled = run.status === 'faellt-aus';
  const isToday = run.date === berlinToday();
  const time = startLabel(division);
  nextSunday.textContent = isToday ? 'Heute' : dateFormatter.format(runDate(run.date));
  nextSunday.classList.toggle('is-cancelled', cancelled);

  // Badge and note in the orange card.
  const badge = el('span', cancelled ? 'run-badge is-cancelled' : 'run-badge', cancelled ? 'Fällt aus' : 'Findet statt');
  runState.replaceChildren(badge);
  if (run.note) runState.append(el('span', 'run-note', run.note));
  runState.hidden = false;

  // The pill in the hero, so a cancellation is seen right away.
  const day = isToday ? 'Heute' : weekdayFormatter.format(runDate(run.date));
  heroStatus.classList.toggle('is-cancelled', cancelled);
  heroStatus.textContent = cancelled
    ? `${day}: Der Lauf fällt aus`
    : `Nächster Lauf: ${day}${time ? ` · ${time}` : ''} · findet statt`;

  if (cancelled) {
    const nextRun = runs.find(item => item.status !== 'faellt-aus');
    const meet = division.meetingPoint ? `, Treffpunkt: ${division.meetingPoint}` : '';
    setLines(nextRunNote, nextRun
      ? `Weiter geht es am ${dateFormatter.format(runDate(nextRun.date))}${time ? ` um ${time}` : ''}${meet}.\nWir freuen uns auf dich.`
      : 'Wann es weitergeht, steht bald hier.\nSchau einfach wieder vorbei.');
  }
  heroStatus.hidden = false;
  renderWeather(run);
}

// Every coming run of every division as schema.org events, so search engines
// know the dates and whether a run is cancelled.
function renderRunsJsonLd() {
  const events = [];
  DIVISIONS.forEach(item => {
    (runsByDivision.get(item.id) || []).forEach(run => {
      if (!run.start) return;
      events.push({
        '@type': 'Event',
        name: `Sunday Runday ${item.name} – Sonntagslauf`,
        description: `Gemeinsamer Lauf der Division ${item.name} ${item.spotPhrase}. Kostenlos, in deinem Tempo, einfach vorbeikommen.${run.note ? ` ${run.note}` : ''}`,
        startDate: run.start,
        endDate: run.end,
        eventStatus: run.status === 'faellt-aus' ? 'https://schema.org/EventCancelled' : 'https://schema.org/EventScheduled',
        eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
        location: {
          '@type': 'Place',
          name: [item.meetingPoint, item.spot].filter(Boolean).join(', '),
          address: { '@type': 'PostalAddress', addressLocality: item.town, postalCode: item.postalCode, addressCountry: 'DE' }
        },
        image: [`${SITE_URL}assets/og-image.jpg`],
        organizer: { '@type': 'SportsOrganization', name: 'Sunday Runday', url: SITE_URL },
        isAccessibleForFree: true,
        offers: { '@type': 'Offer', price: 0, priceCurrency: 'EUR', availability: 'https://schema.org/InStock', url: divisionUrl(item) },
        url: divisionUrl(item)
      });
    });
  });
  let script = document.querySelector('#runs-jsonld');
  if (!events.length) {
    script?.remove();
    return;
  }
  if (!script) {
    script = document.createElement('script');
    script.type = 'application/ld+json';
    script.id = 'runs-jsonld';
    document.head.append(script);
  }
  script.textContent = JSON.stringify({ '@context': 'https://schema.org', '@graph': events });
}

async function loadWeather(id) {
  if (weatherByDivision.has(id)) return;
  weatherByDivision.set(id, null);
  try {
    const response = await fetch(`/api/weather/${encodeURIComponent(id)}`);
    if (!response.ok) return;
    weatherByDivision.set(id, (await response.json()).forecast);
    if (division.id === id) renderRunStatus();
  } catch {
    // No forecast then; the rest of the page is unaffected.
  }
}

async function loadRuns() {
  runsLoadedAt = Date.now();
  try {
    const response = await fetch('/api/runs');
    if (!response.ok) return;
    const data = await response.json();
    runsByDivision.clear();
    data.divisions.forEach(item => runsByDivision.set(item.id, item.runs));
    renderRunStatus();
    renderRunsJsonLd();
    loadWeather(division.id);
  } catch {
    // Server not reachable: the fixed texts stay.
  }
}

if (DIVISIONS.length) {
  loadRuns();
  divisionSelect.addEventListener('change', () => {
    renderRunStatus();
    loadWeather(division.id);
  });
  divisionList.addEventListener('click', event => {
    if (!event.target.closest('button.division-card')) return;
    renderRunStatus();
    loadWeather(division.id);
  });
  // A page left open for a while shows the current state again.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    if (Date.now() - runsLoadedAt > 10 * 60 * 1000) {
      weatherByDivision.clear();
      loadRuns();
    } else {
      renderRunStatus();
    }
  });
}
