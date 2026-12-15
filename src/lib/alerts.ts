// Emails to whoever runs the site when something breaks (src/server/alerts.ts
// sends them). What's here decides who gets them, which errors are worth one,
// and what they say. Personal details are taken out first: an alert says what
// broke and on which kind of page, never whose page it was.
// Pure (unit-tested).

import { APP_NAME } from "@/lib/brand";

type Env = Record<string, string | undefined>;

/** The same problem is emailed once in this long */
export const REPEAT_MS = 24 * 60 * 60 * 1000;
/** Most alerts a day, so a bad day can't use up the email allowance */
export const MAX_ALERTS_A_DAY = 10;
/** Reports from browsers have their own, smaller share: anyone can send those */
export const MAX_BROWSER_ALERTS_A_DAY = 3;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** ALERT_EMAIL, or LEGAL_EMAIL if that's not set; ALERT_EMAIL="off" stops them */
export function alertRecipient(env: Env): string | null {
  const own = env.ALERT_EMAIL?.trim();
  if (own?.toLowerCase() === "off") return null;
  return [own, env.LEGAL_EMAIL?.trim()].find((e) => e && EMAIL.test(e)) ?? null;
}

export type ErrorInfo = { name: string; message: string; stack: string | null; digest: string | null; code: string | null };

export function describeError(error: unknown): ErrorInfo {
  if (typeof error !== "object" || error === null) return { name: "Error", message: String(error), stack: null, digest: null, code: null };
  const e = error as Record<string, unknown>;
  const text = (v: unknown) => (typeof v === "string" && v ? v : null);
  return { name: text(e.name) ?? "Error", message: text(e.message) ?? "(no message)", stack: text(e.stack), digest: text(e.digest), code: text(e.code) };
}

// Not faults in the site: visitors leaving mid-load, losing their connection,
// or still having the version from before an update open
const NOISE = [
  /^((the|this) operation was )?aborted\.?$/i,
  /\bECONNRESET\b/,
  /Failed to find Server Action/i,
  /ChunkLoadError|Failed to load chunk|Loading chunk|dynamically imported module/i,
  /^(Failed to fetch|Load failed|NetworkError\b.*)$/i,
];

export const worthAnAlert = (e: ErrorInfo) => e.name !== "AbortError" && !NOISE.some((re) => re.test(e.message) || re.test(e.name));

/** Takes out links, email addresses and long ids or tokens */
export function scrub(text: string): string {
  return text
    .replace(/\u001b\[[\d;]*m/g, "")
    .replace(/https?:\/\/[^\s/]+\/(_next\/static\/[^\s"'`)?]+)/g, "$1") // the site's own scripts
    .replace(/\b[a-z][a-z0-9+.-]*:\/\/[^\s"'`)]+/gi, "[link]")
    .replace(/[^\s@"'`(=]+@[^\s@"'`)]+\.[^\s@"'`),]+/g, "[email]")
    .replace(/[A-Za-z0-9_-]{20,}/g, (s) => (/\d/.test(s) ? "[id]" : s))
    .replace(/\n\s*\n+/g, "\n")
    .trim();
}

const PRIVATE_LINKS = new Set(["t", "f", "invite", "cal"]);

/** "/trips/cm4x…/map" → "/trips/[…]/map": the kind of page, not which one */
export function pageKind(pathname: string): string {
  const parts = pathname.split(/[?#]/)[0].split("/").filter(Boolean).slice(0, 6);
  return `/${parts.map((p, i) => ((i > 0 && PRIVATE_LINKS.has(parts[0])) || !/^[a-z-]{1,20}$/.test(p) ? "[…]" : p)).join("/")}`;
}

/** Errors with the same key are the same problem */
export const problemKey = (e: ErrorInfo, where: string) => `${where}|${e.name}|${e.code ?? ""}|${scrub(e.message).replace(/\d+/g, "#").slice(0, 300)}`;

export type ErrorSource = {
  /** The page or address it happened on, with no ids in it */
  where: string;
  /** What the site was doing, e.g. "showing a page" */
  doing: string;
  /** For errors in a visitor's browser, e.g. "Safari on iPhone" */
  browser?: string;
};

const when = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeStyle: "short", timeZone: "UTC" });

export function errorAlertEmail(e: ErrorInfo, source: ErrorSource, now: Date): { subject: string; text: string } {
  const frames = scrub(e.stack ?? "")
    .split("\n")
    .filter((l) => /^\s*at |@/.test(l))
    .slice(0, 8)
    .map((l) => `  ${l.trim().slice(0, 200)}`);
  return {
    subject: `${APP_NAME} error on ${source.where}`,
    text: [
      `Something went wrong on ${APP_NAME}.`,
      "",
      `What: ${e.name}${e.code ? ` (${e.code})` : ""}: ${scrub(e.message).slice(0, 1000)}`,
      `Where: ${source.where} (${source.doing})`,
      ...(source.browser ? [`Browser: ${source.browser}`] : []),
      `When: ${when.format(now)} UTC`,
      ...(e.digest ? [`Reference: ${e.digest}`] : []),
      ...(frames.length ? ["", "In the code:", ...frames] : []),
      "",
      source.browser
        ? "This was reported by a visitor's browser, so it isn't in the Vercel logs."
        : `For the full details, open your project in Vercel → Logs${e.digest ? " and search for the reference" : " around that time"}.`,
      "",
      `The same problem is emailed once a day at most, and no more than ${MAX_ALERTS_A_DAY} alerts go out in a day.`,
    ].join("\n"),
  };
}

/** Always worded the same, so repeats can be recognised without the database */
export function databaseDownEmail(siteUrl: string): { subject: string; text: string } {
  return {
    subject: `${APP_NAME} can't reach its database`,
    text: [
      `${APP_NAME} hit an error and couldn't reach its database to look into it.`,
      "",
      `It may have been a brief blip. Check now: ${siteUrl}/api/health`,
      `"database":"up" means it's back. If it says "down", open your project in Neon and look at its status and this month's usage: on the free plan the database stops when the allowance runs out.`,
      "",
      "While it lasts, this is emailed every 6 hours at most.",
    ].join("\n"),
  };
}
