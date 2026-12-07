import {
  weatherSnapshotSchema,
  type AIToolResult,
  type WeatherSnapshot,
} from '../schemas';
import { safeToolError, toolResult, toolSuccess, withToolCache } from './types';

export interface WeatherFetchResult {
  snapshot: WeatherSnapshot;
  source: string;
}

export type WeatherFetcher = (
  destination: string,
  date?: string
) => Promise<WeatherFetchResult | null>;

export interface WeatherToolOptions {
  fetchWeather?: WeatherFetcher;
}

function emptySnapshot(destination: string, date?: string): WeatherSnapshot {
  return weatherSnapshotSchema.parse({
    location: destination,
    date,
    temperature_celsius: null,
    condition: 'Unavailable',
    humidity: null,
    wind_kph: null,
  });
}

async function fetchJson(url: URL): Promise<unknown | null> {
  const response = await fetch(url, {
    headers: { 'User-Agent': 'TripTally/1.0 (AI itinerary planner)' },
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) return null;
  return response.json();
}

function weatherConditionFromCode(code: number | undefined): string {
  if (code === 0) return 'Clear';
  if (code === 1 || code === 2 || code === 3) return 'Partly cloudy';
  if (code === 45 || code === 48) return 'Fog';
  if (code !== undefined && code >= 51 && code <= 67) return 'Rain';
  if (code !== undefined && code >= 71 && code <= 77) return 'Snow';
  if (code === 80 || code === 81 || code === 82) return 'Showers';
  if (code !== undefined && code >= 95) return 'Thunderstorm';
  return 'Unknown';
}

async function fetchWeatherstack(
  destination: string,
  date?: string
): Promise<WeatherFetchResult | null> {
  const accessKey = process.env.WEATHER_STACK_API;
  if (!accessKey) return null;

  const url = new URL('https://api.apilayer.net/weatherstack/current');
  url.searchParams.set('access_key', accessKey);
  url.searchParams.set('query', destination);
  const payload = (await fetchJson(url)) as {
    current?: {
      temperature?: number;
      weather_descriptions?: string[];
      humidity?: number;
      wind_speed?: number;
    };
  } | null;
  const current = payload?.current;
  if (!current) return null;

  return {
    source: 'weatherstack',
    snapshot: weatherSnapshotSchema.parse({
      location: destination,
      date,
      temperature_celsius: typeof current.temperature === 'number' ? current.temperature : null,
      condition: current.weather_descriptions?.[0] || 'Unknown',
      humidity: typeof current.humidity === 'number' ? current.humidity : null,
      wind_kph: typeof current.wind_speed === 'number' ? current.wind_speed : null,
    }),
  };
}

async function fetchOpenMeteo(
  destination: string,
  date?: string
): Promise<WeatherFetchResult | null> {
  const geocodeUrl = new URL('https://nominatim.openstreetmap.org/search');
  geocodeUrl.searchParams.set('format', 'json');
  geocodeUrl.searchParams.set('limit', '1');
  geocodeUrl.searchParams.set('q', destination);
  const geocode = (await fetchJson(geocodeUrl)) as Array<{ lat?: string; lon?: string }> | null;
  const first = geocode?.[0];
  const lat = Number(first?.lat);
  const lon = Number(first?.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;

  const forecastUrl = new URL('https://api.open-meteo.com/v1/forecast');
  forecastUrl.searchParams.set('latitude', String(lat));
  forecastUrl.searchParams.set('longitude', String(lon));
  forecastUrl.searchParams.set(
    'current',
    'temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m'
  );
  forecastUrl.searchParams.set('timezone', 'auto');
  const payload = (await fetchJson(forecastUrl)) as {
    current?: {
      temperature_2m?: number;
      relative_humidity_2m?: number;
      weather_code?: number;
      wind_speed_10m?: number;
    };
  } | null;
  const current = payload?.current;
  if (!current) return null;

  return {
    source: 'open-meteo',
    snapshot: weatherSnapshotSchema.parse({
      location: destination,
      date,
      temperature_celsius:
        typeof current.temperature_2m === 'number' ? current.temperature_2m : null,
      condition: weatherConditionFromCode(current.weather_code),
      humidity:
        typeof current.relative_humidity_2m === 'number' ? current.relative_humidity_2m : null,
      wind_kph: typeof current.wind_speed_10m === 'number' ? current.wind_speed_10m : null,
    }),
  };
}

async function fetchDefaultWeather(
  destination: string,
  date?: string
): Promise<WeatherFetchResult | null> {
  const weatherstack = await fetchWeatherstack(destination, date);
  if (weatherstack) return weatherstack;
  return fetchOpenMeteo(destination, date);
}

export async function getWeather(
  destination: string,
  date?: string,
  options: WeatherToolOptions = {}
): Promise<AIToolResult<WeatherSnapshot>> {
  return withToolCache(
    'weather',
    { destination, date },
    async () => {
      try {
        const result = options.fetchWeather
          ? await options.fetchWeather(destination, date)
          : await fetchDefaultWeather(destination, date);

        if (!result) {
          return toolResult(emptySnapshot(destination, date), 'none', {
            error: 'Weather data unavailable',
          });
        }
        return toolSuccess(result.snapshot, result.source);
      } catch (error) {
        return toolResult(emptySnapshot(destination, date), 'none', {
          error: safeToolError(error, 'Weather lookup failed'),
        });
      }
    },
    1800
  );
}
