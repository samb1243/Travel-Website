// Weather for a trip's stops: the forecast for the next 16 days, and typical
// weather (the last few years on the same dates) further out. Pure functions
// (unit-tested); fetching and caching are in src/server/weather.ts.
//
// Data: Open-Meteo (open-meteo.com), free, no key; their licence (CC BY 4.0)
// asks for the "Weather data by Open-Meteo.com" credit shown with it.

import { addDays, parseDateOnly, toDateOnly } from "@/lib/dates";
import { formatTemp } from "@/lib/display";

export const WEATHER_CREDIT = { label: "Weather data by Open-Meteo.com", href: "https://open-meteo.com/" };

/** Open-Meteo forecasts 16 days ahead, today included */
export const FORECAST_DAYS = 16;
/** Typical weather is averaged over this many past years */
export const TYPICAL_YEARS = 3;
/** Days of a stay looked at (long stays: the first two weeks) */
export const MAX_STAY_DAYS = 14;
/** A day counts as rainy from this much rain (mm), or this chance of rain (%) in a forecast */
export const RAINY_MM = 1;
export const RAINY_CHANCE = 50;

export type DayWeather = { date: string; code: number; max: number; min: number; rainChance: number | null };
export type TypicalWeather = { code: number; max: number; min: number; rainyShare: number; years: number };
/** Forecast days that fall in the stay, and typical weather for days beyond the forecast */
export type StopWeather = { forecast: DayWeather[]; typical: TypicalWeather | null };

// WMO weather codes, as Open-Meteo uses them
const CODES: [number[], string, string][] = [
  [[0], "Clear", "☀️"],
  [[1], "Mostly clear", "🌤️"],
  [[2], "Partly cloudy", "⛅"],
  [[3], "Cloudy", "☁️"],
  [[45, 48], "Fog", "🌫️"],
  [[51, 53, 55, 56, 57], "Drizzle", "🌦️"],
  [[61, 63, 65, 66, 67], "Rain", "🌧️"],
  [[80, 81, 82], "Showers", "🌦️"],
  [[71, 73, 75, 77, 85, 86], "Snow", "🌨️"],
  [[95, 96, 99], "Thunderstorms", "⛈️"],
];

export function describeWeather(code: number): { label: string; emoji: string } {
  const found = CODES.find(([codes]) => codes.includes(code));
  return found ? { label: found[1], emoji: found[2] } : { label: "Mixed", emoji: "🌡️" };
}

/** Roughly 10 km: enough for weather, better for caching, and says less about where exactly */
export const roundCoord = (n: number) => Math.round(n * 10) / 10;

/** The days you're at a stop: arrival to leaving (inclusive), at most MAX_STAY_DAYS */
export function stayDates(arriveOn: string, departOn: string | null): string[] {
  const start = parseDateOnly(arriveOn);
  const end = departOn && departOn >= arriveOn ? parseDateOnly(departOn) : start;
  const out: string[] = [];
  for (let d = start; d <= end && out.length < MAX_STAY_DAYS; d = addDays(d, 1)) out.push(toDateOnly(d));
  return out;
}

/** The last day with a forecast */
export const forecastHorizon = (today: string) => toDateOnly(addDays(parseDateOnly(today), FORECAST_DAYS - 1));

/** Which of the days need a forecast, and which typical weather; past days need neither */
export function splitStay(dates: string[], today: string): { forecast: string[]; typical: string[] } {
  const horizon = forecastHorizon(today);
  return {
    forecast: dates.filter((d) => d >= today && d <= horizon),
    typical: dates.filter((d) => d > horizon),
  };
}

/**
 * The same calendar dates in each of the last TYPICAL_YEARS years whose data is
 * complete (archive data arrives a few days late), as [start, end] pairs.
 */
export function typicalRanges(dates: string[], today: string): [string, string][] {
  if (!dates.length) return [];
  const first = dates[0];
  const last = dates[dates.length - 1];
  const settled = toDateOnly(addDays(parseDateOnly(today), -7));
  const shift = (date: string, years: number) => {
    const d = parseDateOnly(date);
    d.setUTCFullYear(d.getUTCFullYear() - years);
    return toDateOnly(d);
  };
  const ranges: [string, string][] = [];
  for (let back = 1; ranges.length < TYPICAL_YEARS && back <= TYPICAL_YEARS + 2; back++) {
    const range: [string, string] = [shift(first, back), shift(last, back)];
    if (range[1] <= settled) ranges.push(range);
  }
  return ranges;
}

type PastDay = { code: number; max: number; min: number; rain: number };

/** Averages past years' days into "usually 14–22°C, rain on 3 in 10 days" */
export function summariseTypical(years: PastDay[][]): TypicalWeather | null {
  const days = years.flat().filter((d) => Number.isFinite(d.max) && Number.isFinite(d.min));
  if (!days.length) return null;
  const avg = (xs: number[]) => Math.round(xs.reduce((s, x) => s + x, 0) / xs.length);
  const counts = new Map<string, { code: number; n: number }>();
  for (const d of days) {
    const key = describeWeather(d.code).label;
    const c = counts.get(key) ?? { code: d.code, n: 0 };
    c.n++;
    counts.set(key, c);
  }
  const common = [...counts.values()].sort((a, b) => b.n - a.n)[0].code;
  return {
    code: common,
    max: avg(days.map((d) => d.max)),
    min: avg(days.map((d) => d.min)),
    rainyShare: days.filter((d) => d.rain >= RAINY_MM).length / days.length,
    years: years.filter((y) => y.length).length,
  };
}

/** For a stop's chip: the warmest high, the coldest low, the most notable sky, rainy days */
export function summariseForecast(days: DayWeather[]): { code: number; max: number; min: number; rainyDays: number } | null {
  if (!days.length) return null;
  // The "worst" sky is the most useful one to show: rain matters more than cloud
  const severity = (code: number) => CODES.findIndex(([codes]) => codes.includes(code));
  const code = days.reduce((worst, d) => (severity(d.code) > severity(worst) ? d.code : worst), days[0].code);
  return {
    code,
    max: Math.max(...days.map((d) => d.max)),
    min: Math.min(...days.map((d) => d.min)),
    rainyDays: days.filter((d) => (d.rainChance ?? 0) >= RAINY_CHANCE).length,
  };
}

/** "1 in 3 days", "most days", "rarely" */
export function rainyShareText(share: number): string {
  if (share < 0.1) return "rarely rains";
  if (share >= 0.6) return "rain most days";
  const days = Math.round(share * 10);
  return `rain on about ${days} in 10 days`;
}

/** "14°" from °C; with imperial: true, in °F */
export const temp = (c: number, prefs?: { imperial: boolean }) => formatTemp(c, prefs);
