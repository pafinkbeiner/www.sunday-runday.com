import type { Division } from './divisions.ts';

// Dates are handled as 'YYYY-MM-DD' strings in the club's time zone, Berlin.

const TIME_ZONE = 'Europe/Berlin';
const DAY = 24 * 60 * 60 * 1000;

const partsFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
});
const offsetFormatter = new Intl.DateTimeFormat('en-US', { timeZone: TIME_ZONE, timeZoneName: 'longOffset' });

function berlinNow(now: Date): { date: string; minutes: number } {
  const parts = partsFormatter.formatToParts(now);
  const get = (type: string) => parts.find(part => part.type === type)!.value;
  return { date: `${get('year')}-${get('month')}-${get('day')}`, minutes: Number(get('hour')) * 60 + Number(get('minute')) };
}

const toUtc = (date: string) => Date.parse(`${date}T00:00:00Z`);
const fromUtc = (time: number) => new Date(time).toISOString().slice(0, 10);

export function addDays(date: string, days: number): string {
  return fromUtc(toUtc(date) + days * DAY);
}

export function isValidDate(date: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && fromUtc(toUtc(date)) === date;
}

export function isSunday(date: string): boolean {
  return new Date(toUtc(date)).getUTCDay() === 0;
}

export function today(now = new Date()): string {
  return berlinNow(now).date;
}

const minutesOf = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));

// The next run: today while today's run has not ended yet, otherwise the
// coming Sunday. Without a start time, Sunday counts until midnight.
export function nextSunday(division: Division, now = new Date()): string {
  const { date, minutes } = berlinNow(now);
  const weekday = new Date(toUtc(date)).getUTCDay();
  if (weekday === 0) {
    const end = division.startTime ? minutesOf(division.startTime) + division.durationMinutes : 24 * 60;
    return minutes < end ? date : addDays(date, 7);
  }
  return addDays(date, 7 - weekday);
}

// UTC offset of Berlin at a wall-clock time, e.g. '+01:00' in winter.
function berlinOffset(date: string, time: string): string {
  const base = toUtc(date) + minutesOf(time) * 60_000;
  for (const hours of [1, 2]) {
    const name = offsetFormatter.formatToParts(new Date(base - hours * 3_600_000)).find(part => part.type === 'timeZoneName')?.value;
    if (name === `GMT+0${hours}:00`) return `+0${hours}:00`;
  }
  return '+01:00';
}

// ISO 8601 with offset, as schema.org and calendars expect it.
export function localIso(date: string, time: string, plusMinutes = 0): string {
  const total = minutesOf(time) + plusMinutes;
  const day = addDays(date, Math.floor(total / (24 * 60)));
  const rest = total % (24 * 60);
  const clock = `${String(Math.floor(rest / 60)).padStart(2, '0')}:${String(rest % 60).padStart(2, '0')}`;
  return `${day}T${clock}:00${berlinOffset(day, clock)}`;
}
