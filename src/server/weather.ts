import "server-only";
import { db } from "@/lib/db";
import {
  roundCoord,
  splitStay,
  stayDates,
  summariseTypical,
  typicalRanges,
  type DayWeather,
  type StopWeather,
} from "@/lib/weather";

// Weather for a trip's upcoming stops, from Open-Meteo. Never throws and never
// holds a page up: callers pass the promise down and the weather streams in
// when it's ready. Only rounded coordinates and dates are sent.
//
// Set WEATHER=off to switch it off (the browser tests do).

const FORECAST_URL = process.env.WEATHER_FORECAST_URL ?? "https://api.open-meteo.com/v1/forecast";
const ARCHIVE_URL = process.env.WEATHER_ARCHIVE_URL ?? "https://archive-api.open-meteo.com/v1/archive";
const FORECAST_TTL_MS = 3 * 60 * 60 * 1000;
const TYPICAL_TTL_MS = 30 * 24 * 60 * 60 * 1000;
/** Keep page loads light: weather for the next few stops only */
const MAX_STOPS = 12;

export type WeatherStop = { id: string; lat: number | null; lng: number | null; arriveOn: string | null; departOn: string | null };

export const weatherEnabled = () => process.env.WEATHER !== "off";

/** Weather per stop id, for stops with a location and dates that haven't passed. */
export async function getTripWeather(stops: WeatherStop[], today: string): Promise<Record<string, StopWeather>> {
  if (!weatherEnabled()) return {};
  const upcoming = stops
    .filter((s): s is WeatherStop & { lat: number; lng: number; arriveOn: string } => s.lat !== null && s.lng !== null && !!s.arriveOn)
    .filter((s) => (s.departOn ?? s.arriveOn) >= today)
    .slice(0, MAX_STOPS);

  const results = await Promise.all(
    upcoming.map(async (s): Promise<[string, StopWeather] | null> => {
      try {
        const lat = roundCoord(s.lat);
        const lng = roundCoord(s.lng);
        const { forecast: fDates, typical: tDates } = splitStay(stayDates(s.arriveOn, s.departOn), today);
        const [forecast, typical] = await Promise.all([
          // Each part on its own: a failed forecast still leaves typical weather, and the other way round
          fDates.length ? forecastFor(lat, lng).then((days) => days.filter((d) => fDates.includes(d.date)), skipped<DayWeather[]>([])) : [],
          tDates.length ? typicalFor(lat, lng, tDates, today).catch(skipped(null)) : null,
        ]);
        return forecast.length || typical ? [s.id, { forecast, typical }] : null;
      } catch (e) {
        console.warn("[weather] skipped a stop:", e instanceof Error ? e.message : e);
        return null;
      }
    }),
  );
  return Object.fromEntries(results.filter((r): r is [string, StopWeather] => r !== null));
}

const skipped =
  <T,>(fallback: T) =>
  (e: unknown): T => {
    console.warn("[weather]", e instanceof Error ? e.message : e);
    return fallback;
  };

// --- Fetching, with a database cache ----------------------------------------

const inFlight = new Map<string, Promise<unknown>>();

/** The cached value if fresh, else fetches (once at a time per key) and stores it */
async function cached<T>(key: string, ttlMs: number, load: () => Promise<T>): Promise<T> {
  const row = await db.weatherCache.findUnique({ where: { key } });
  if (row && Date.now() - row.fetchedAt.getTime() < ttlMs) return row.data as T;
  let pending = inFlight.get(key) as Promise<T> | undefined;
  if (!pending) {
    pending = load()
      .then(async (data) => {
        const json = data as object;
        await db.weatherCache.upsert({ where: { key }, create: { key, data: json }, update: { data: json, fetchedAt: new Date() } });
        return data;
      })
      .catch((e) => {
        // A stale copy beats nothing
        if (row) return row.data as T;
        throw e;
      })
      .finally(() => inFlight.delete(key));
    inFlight.set(key, pending);
  }
  return pending;
}

async function getJson(url: URL): Promise<Record<string, unknown>> {
  const res = await fetch(url, { signal: AbortSignal.timeout(5000), headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`Open-Meteo answered ${res.status}`);
  return (await res.json()) as Record<string, unknown>;
}

type Daily = { time?: string[]; weather_code?: number[]; temperature_2m_max?: number[]; temperature_2m_min?: number[] };

function forecastFor(lat: number, lng: number): Promise<DayWeather[]> {
  return cached(`forecast:${lat},${lng}`, FORECAST_TTL_MS, async () => {
    const url = new URL(FORECAST_URL);
    url.search = new URLSearchParams({
      latitude: String(lat),
      longitude: String(lng),
      daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max",
      timezone: "auto",
      forecast_days: "16",
    }).toString();
    const daily = (await getJson(url)).daily as (Daily & { precipitation_probability_max?: (number | null)[] }) | undefined;
    if (!daily?.time) throw new Error("Open-Meteo forecast wasn't in the expected format");
    return daily.time.map((date, i) => ({
      date,
      code: daily.weather_code?.[i] ?? -1,
      max: daily.temperature_2m_max?.[i] ?? NaN,
      min: daily.temperature_2m_min?.[i] ?? NaN,
      rainChance: daily.precipitation_probability_max?.[i] ?? null,
    })).filter((d) => Number.isFinite(d.max) && Number.isFinite(d.min));
  });
}

function typicalFor(lat: number, lng: number, dates: string[], today: string) {
  const ranges = typicalRanges(dates, today);
  if (!ranges.length) return Promise.resolve(null);
  // Same calendar dates every year: one cache entry per place and window
  const key = `typical:${lat},${lng}:${dates[0].slice(5)}:${dates[dates.length - 1].slice(5)}`;
  return cached(key, TYPICAL_TTL_MS, async () => {
    const years = await Promise.all(
      ranges.map(async ([start, end]) => {
        const url = new URL(ARCHIVE_URL);
        url.search = new URLSearchParams({
          latitude: String(lat),
          longitude: String(lng),
          start_date: start,
          end_date: end,
          daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum",
          timezone: "auto",
        }).toString();
        const daily = (await getJson(url)).daily as (Daily & { precipitation_sum?: (number | null)[] }) | undefined;
        return (daily?.time ?? []).map((_, i) => ({
          code: daily?.weather_code?.[i] ?? -1,
          max: daily?.temperature_2m_max?.[i] ?? NaN,
          min: daily?.temperature_2m_min?.[i] ?? NaN,
          rain: daily?.precipitation_sum?.[i] ?? 0,
        }));
      }),
    );
    const typical = summariseTypical(years);
    if (!typical) throw new Error("No past weather for these dates");
    return typical;
  });
}

/** Daily job: drop cache rows nobody has needed for a while */
export async function cleanWeatherCache(now = new Date()) {
  await db.weatherCache.deleteMany({ where: { fetchedAt: { lt: new Date(now.getTime() - 2 * TYPICAL_TTL_MS) } } });
}
