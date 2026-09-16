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

document.querySelector('#calendar-button').addEventListener('click', () => {
  const date = getNextSunday();
  const endDate = new Date(date);
  endDate.setUTCDate(endDate.getUTCDate() + 1);
  const calendarDate = value => value.toISOString().slice(0, 10).replaceAll('-', '');
  const stamp = new Date().toISOString().replaceAll('-', '').replaceAll(':', '').replace(/\.\d{3}/, '');
  const contents = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Sunday Runday//Sonntagslauf//DE',
    'CALSCALE:GREGORIAN', 'BEGIN:VEVENT',
    `UID:sunday-runday-${calendarDate(date)}@sunday-runday.com`,
    `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${calendarDate(date)}`,
    `DTEND;VALUE=DATE:${calendarDate(endDate)}`,
    'SUMMARY:Sunday Runday – Sonntag vormerken',
    'LOCATION:Nagoldtalsperre\\, Seewald',
    'DESCRIPTION:Sonntag zum Mitlaufen vormerken. Uhrzeit und genauer',
    '  Treffpunkt folgen auf www.sunday-runday.com. Bitte vor dem Lauf',
    '  dort die aktuellen Angaben ansehen.',
    'STATUS:TENTATIVE', 'TRANSP:TRANSPARENT', 'END:VEVENT', 'END:VCALENDAR', ''
  ].join('\r\n');
  const url = URL.createObjectURL(new Blob([contents], { type: 'text/calendar;charset=utf-8' }));
  const download = document.createElement('a');
  download.href = url;
  download.download = `sunday-runday-${calendarDate(date)}.ics`;
  document.body.append(download);
  download.click();
  download.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  document.querySelector('#calendar-status').textContent = 'Kalenderdatei erstellt. Öffne sie in deiner Kalender-App, um den Sonntag vorzumerken.';
});
