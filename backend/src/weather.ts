// Forecast for the start of a run, from Open-Meteo (https://open-meteo.com,
// data under CC BY 4.0). Our server asks, never the visitor's browser, so no
// visitor data reaches Open-Meteo. Answers are kept for a while, so Open-Meteo
// sees at most a few requests per hour no matter how many people visit.

export interface Forecast {
  date: string;
  time: string;
  temperature: number;
  apparentTemperature: number;
  precipitationProbability: number | null;
  windSpeed: number;
  weatherCode: number;
  description: string;
  kind: 'sonne' | 'wolkig' | 'bedeckt' | 'nebel' | 'regen' | 'schnee' | 'gewitter';
}

const FRESH_MS = 30 * 60 * 1000;
const RETRY_MS = 5 * 60 * 1000;
const TIMEOUT_MS = 5000;

// WMO weather codes as used by Open-Meteo.
function describe(code: number): Pick<Forecast, 'description' | 'kind'> {
  if (code === 0) return { description: 'Sonnig', kind: 'sonne' };
  if (code === 1) return { description: 'Überwiegend sonnig', kind: 'sonne' };
  if (code === 2) return { description: 'Teils bewölkt', kind: 'wolkig' };
  if (code === 3) return { description: 'Bedeckt', kind: 'bedeckt' };
  if (code === 45 || code === 48) return { description: 'Nebel', kind: 'nebel' };
  if (code >= 51 && code <= 55) return { description: 'Nieselregen', kind: 'regen' };
  if (code === 56 || code === 57) return { description: 'Gefrierender Niesel', kind: 'regen' };
  if (code === 61) return { description: 'Leichter Regen', kind: 'regen' };
  if (code === 63) return { description: 'Regen', kind: 'regen' };
  if (code === 65) return { description: 'Starker Regen', kind: 'regen' };
  if (code === 66 || code === 67) return { description: 'Gefrierender Regen', kind: 'regen' };
  if (code === 71) return { description: 'Leichter Schneefall', kind: 'schnee' };
  if (code === 73) return { description: 'Schneefall', kind: 'schnee' };
  if (code === 75) return { description: 'Starker Schneefall', kind: 'schnee' };
  if (code === 77) return { description: 'Schneegriesel', kind: 'schnee' };
  if (code >= 80 && code <= 82) return { description: 'Regenschauer', kind: 'regen' };
  if (code === 85 || code === 86) return { description: 'Schneeschauer', kind: 'schnee' };
  if (code === 95) return { description: 'Gewitter', kind: 'gewitter' };
  if (code === 96 || code === 99) return { description: 'Gewitter mit Hagel', kind: 'gewitter' };
  return { description: 'Wechselhaft', kind: 'wolkig' };
}

interface OpenMeteoAnswer {
  hourly?: {
    time?: string[];
    temperature_2m?: (number | null)[];
    apparent_temperature?: (number | null)[];
    precipitation_probability?: (number | null)[];
    weather_code?: (number | null)[];
    wind_speed_10m?: (number | null)[];
  };
}

async function fetchForecast(latitude: number, longitude: number, date: string, time: string): Promise<Forecast | null> {
  const url = new URL('https://api.open-meteo.com/v1/forecast');
  url.search = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    hourly: 'temperature_2m,apparent_temperature,precipitation_probability,weather_code,wind_speed_10m',
    timezone: 'Europe/Berlin',
    wind_speed_unit: 'kmh',
    start_date: date,
    end_date: date
  }).toString();

  const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS), headers: { accept: 'application/json' } });
  if (!response.ok) throw new Error(`Open-Meteo antwortet mit ${response.status}`);
  const hourly = ((await response.json()) as OpenMeteoAnswer).hourly;

  // The hour in which the run starts, e.g. 09:30 → 09:00.
  const index = hourly?.time?.indexOf(`${date}T${time.slice(0, 2)}:00`) ?? -1;
  if (!hourly || index < 0) return null;
  const temperature = hourly.temperature_2m?.[index];
  const apparentTemperature = hourly.apparent_temperature?.[index];
  const weatherCode = hourly.weather_code?.[index];
  const windSpeed = hourly.wind_speed_10m?.[index];
  if (temperature == null || apparentTemperature == null || weatherCode == null || windSpeed == null) return null;

  return {
    date,
    time,
    temperature: Math.round(temperature),
    apparentTemperature: Math.round(apparentTemperature),
    precipitationProbability: hourly.precipitation_probability?.[index] ?? null,
    windSpeed: Math.round(windSpeed),
    weatherCode,
    ...describe(weatherCode)
  };
}

interface Entry {
  expires: number;
  value: Promise<Forecast | null>;
}

export function weatherService(): (latitude: number, longitude: number, date: string, time: string) => Promise<Forecast | null> {
  const cache = new Map<string, Entry>();
  return (latitude, longitude, date, time) => {
    const now = Date.now();
    for (const [key, entry] of cache) if (entry.expires <= now) cache.delete(key);

    const key = `${latitude},${longitude},${date},${time}`;
    const cached = cache.get(key);
    if (cached) return cached.value;

    const entry: Entry = { expires: now + FRESH_MS, value: Promise.resolve(null) };
    entry.value = fetchForecast(latitude, longitude, date, time).catch(error => {
      // Shown in the server log only; the page then simply shows no forecast.
      console.error(`Wetter nicht verfügbar: ${error instanceof Error ? error.message : String(error)}`);
      entry.expires = Date.now() + RETRY_MS;
      return null;
    });
    cache.set(key, entry);
    return entry.value;
  };
}
