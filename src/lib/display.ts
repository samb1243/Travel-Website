// How someone likes times and distances shown (Settings → Time and units):
// 24-hour or 12-hour clocks, km and °C or miles and °F. Pure (unit-tested).

export type DisplayPrefs = { hour12: boolean; imperial: boolean };

export const DEFAULT_DISPLAY: DisplayPrefs = { hour12: false, imperial: false };

/** Only the two known flags, as booleans: for values read back from the browser */
export function cleanDisplayPrefs(value: unknown): DisplayPrefs {
  const v = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
  return { hour12: v.hour12 === true, imperial: v.imperial === true };
}

const LOCALE = "en-GB";
const clocks = {
  // Wall-clock times (bookings) are stored as UTC so they never shift
  wall24: new Intl.DateTimeFormat(LOCALE, { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "UTC" }),
  wall12: new Intl.DateTimeFormat(LOCALE, { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "UTC" }),
};

/** A booking's wall-clock time: "18:40" or "6:40 pm" */
export function formatClock(date: Date, prefs: Pick<DisplayPrefs, "hour12"> = DEFAULT_DISPLAY): string {
  return (prefs.hour12 ? clocks.wall12 : clocks.wall24).format(date);
}

/** A moment in this device's own time zone (when a comment was written): "09:05" or "9:05 am" */
export function formatLocalTime(date: Date, prefs: Pick<DisplayPrefs, "hour12"> = DEFAULT_DISPLAY): string {
  return date.toLocaleTimeString(LOCALE, prefs.hour12 ? { hour: "numeric", minute: "2-digit", hour12: true } : { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
}

const KM_PER_MILE = 1.609344;
const whole = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });

/** "1,234 km" or "767 miles" */
export function formatDistance(km: number, prefs: Pick<DisplayPrefs, "imperial"> = DEFAULT_DISPLAY): string {
  if (!prefs.imperial) return `${whole.format(km)} km`;
  const miles = Math.round(km / KM_PER_MILE);
  return `${whole.format(miles)} ${miles === 1 ? "mile" : "miles"}`;
}

/** A temperature from °C, without the unit letter: "14°" or "57°" (see tempUnit) */
export function formatTemp(celsius: number, prefs: Pick<DisplayPrefs, "imperial"> = DEFAULT_DISPLAY): string {
  return `${Math.round(prefs.imperial ? (celsius * 9) / 5 + 32 : celsius)}°`;
}

export const tempUnit = (prefs: Pick<DisplayPrefs, "imperial"> = DEFAULT_DISPLAY) => (prefs.imperial ? "F" : "C");

/** An "HH:MM" wall-clock time: "18:40", or "6:40 pm" with 12-hour times */
export function formatHhmm(hhmm: string, prefs: Pick<DisplayPrefs, "hour12"> = DEFAULT_DISPLAY): string {
  const [h, m] = hhmm.split(":").map(Number);
  if (!Number.isInteger(h) || !Number.isInteger(m)) return hhmm;
  return formatClock(new Date(Date.UTC(2000, 0, 1, h, m)), prefs);
}
