// Who runs the site, and the outside services that handle people's data, for
// the privacy policy (/privacy) and terms (/terms). The operator's details come
// from the environment so the pages need no code change at launch; until they're
// set, the pages show a visible placeholder and the live server warns.
// Pure (unit-tested).

import { feedbackFormFrom } from "@/lib/feedback";
import { supportLinkFrom } from "@/lib/support";

type Env = Record<string, string | undefined>;

/** Bump these when the wording changes in a way people should know about */
export const PRIVACY_UPDATED = "15 December 2026";
export const TERMS_UPDATED = "15 December 2026";

export type Operator = {
  /** The person or business responsible, e.g. "Sam Smith" or "Wayfold Ltd" */
  name: string | null;
  /** Where people write about privacy, their data or the terms */
  email: string | null;
  /** Postal address, if you have one to publish (a business must) */
  address: string | null;
  /** Whose law applies to the terms, e.g. "England and Wales" */
  law: string;
};

export function operatorFrom(env: Env): Operator {
  const v = (k: string) => env[k]?.trim() || null;
  const email = v("LEGAL_EMAIL");
  return {
    name: v("LEGAL_NAME"),
    email: email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null,
    address: v("LEGAL_ADDRESS"),
    law: v("LEGAL_LAW") ?? "England and Wales",
  };
}

/**
 * Outside services that handle personal data for the site ("subprocessors"),
 * what they get and why. `when` says if it's always used or only in some cases.
 * Keep this in step with the code: anything new that receives user data goes here.
 */
export const SUBPROCESSORS = [
  {
    name: "Vercel",
    purpose: "Hosts the website and runs the daily email job",
    data: "Everything you send to the site passes through it; it keeps request logs (IP address, pages visited) for a short time",
    where: "USA and EU",
    when: "Always",
    href: "https://vercel.com/legal/privacy-policy",
  },
  {
    name: "Neon",
    purpose: "Database",
    data: "Your account and everything you save: trips, bookings, documents, photos, comments, spending",
    where: "Region chosen at setup", // replaced by the real one in subprocessorsFor
    when: "Always",
    href: "https://neon.com/privacy-policy",
  },
  {
    name: "Resend",
    purpose: "Sends emails",
    data: "Your name, email address and the email's contents (password resets, reminders, group updates)",
    where: "USA",
    when: "When an email is sent to you",
    href: "https://resend.com/legal/privacy-policy",
  },
  {
    name: "MapTiler",
    purpose: "Map images",
    data: "Your browser asks it for map tiles, so it sees your IP address and which part of the map you view",
    where: "Switzerland and EU",
    when: "When you open a map",
    href: "https://www.maptiler.com/privacy-policy/",
  },
  {
    name: "OpenStreetMap Foundation (Nominatim)",
    purpose: "Place search",
    data: "The place name you type, sent from our server (not your IP address)",
    where: "UK and EU",
    when: "When you search for a place",
    href: "https://osmfoundation.org/wiki/Privacy_Policy",
  },
  {
    name: "Open-Meteo",
    purpose: "Weather",
    data: "Rounded map coordinates and dates of your stops, sent from our server; nothing about you",
    where: "EU",
    when: "When a trip shows weather",
    href: "https://open-meteo.com/en/terms",
  },
  {
    name: "Anthropic",
    purpose: "Reads booking emails you paste, if you ask it to",
    data: "The text of that one email",
    where: "USA",
    when: 'Only when you press "Read it with Claude"',
    href: "https://www.anthropic.com/legal/privacy",
    only: "claude",
  },
  {
    name: "Google",
    purpose: "Sign in with Google",
    data: "Google tells us your name, email address and profile photo",
    where: "USA and worldwide",
    when: "Only if you sign in with Google",
    href: "https://policies.google.com/privacy",
    only: "google",
  },
  {
    name: "Google Forms",
    purpose: "Collects feedback and bug reports",
    data: "What you write in the form. Opening it is a visit to Google, which sees your IP address",
    where: "USA and worldwide",
    when: "Only if you open the feedback form",
    href: "https://policies.google.com/privacy",
    only: "feedback",
  },
] as const;

export type Subprocessor = (typeof SUBPROCESSORS)[number];

/** Optional features that send data to another company, each on only once it's set up */
export type OptionalServices = { google: boolean; claude: boolean; tips: boolean; feedback: boolean };

export function optionalServicesFrom(env: Env): OptionalServices {
  const set = (k: string) => Boolean(env[k]?.trim());
  return {
    google: set("GOOGLE_CLIENT_ID") && set("GOOGLE_CLIENT_SECRET"),
    claude: set("ANTHROPIC_API_KEY"),
    tips: supportLinkFrom(env) !== null,
    feedback: feedbackFormFrom(env) !== null,
  };
}

// Neon's regions (from the database address), as a reader would name them
const NEON_REGIONS: Record<string, string> = {
  "aws-eu-west-2": "UK (London)",
  "aws-eu-central-1": "Germany (Frankfurt)",
  "azure-gwc": "Germany (Frankfurt)",
  "aws-us-east-1": "USA",
  "aws-us-east-2": "USA",
  "aws-us-west-2": "USA",
  "azure-eastus2": "USA",
  "azure-westus3": "USA",
  "aws-ap-southeast-1": "Singapore",
  "aws-ap-southeast-2": "Australia",
  "aws-sa-east-1": "Brazil",
};

/** Where the database is, read from its address; null if it isn't a known Neon region */
export function databaseRegionFrom(env: Env): string | null {
  let host: string;
  try {
    host = new URL(env.DATABASE_URL ?? "").hostname.toLowerCase();
  } catch {
    return null;
  }
  const m = host.match(/\.([a-z0-9-]+)\.(aws|azure)\.neon\.tech$/);
  return m ? (NEON_REGIONS[`${m[2]}-${m[1]}`] ?? null) : null;
}

/**
 * The services list as it applies to this site: optional ones only once
 * they're set up, and the database's real region.
 */
export function subprocessorsFor(env: Env): Subprocessor[] {
  const on = optionalServicesFrom(env);
  const region = databaseRegionFrom(env);
  return SUBPROCESSORS.filter((s) => !("only" in s) || on[s.only]).map((s) =>
    s.name === "Neon" && region ? { ...s, where: region } : s,
  ) as Subprocessor[];
}

/** Open-source work and data the site uses that asks for a credit */
export const CREDITS = [
  { what: "Overpass typeface", who: "Delve Withrington, Red Hat and contributors", licence: "SIL Open Font License 1.1", href: "https://overpassfont.org" },
  {
    what: "Flag emoji (Twemoji Country Flags)",
    who: "Twitter, Inc. and contributors, packaged by TalkJS",
    licence: "CC BY 4.0",
    href: "https://github.com/talkjs/country-flag-emoji-polyfill",
  },
  { what: "Icons (Lucide)", who: "Lucide contributors", licence: "ISC", href: "https://lucide.dev" },
  { what: "Map data", who: "© OpenStreetMap contributors", licence: "ODbL", href: "https://www.openstreetmap.org/copyright" },
  { what: "Weather data", who: "Open-Meteo.com", licence: "CC BY 4.0", href: "https://open-meteo.com/" },
  { what: "Exchange rates", who: "Rates by Exchange Rate API", licence: "Free use with credit", href: "https://www.exchangerate-api.com" },
] as const;
