// Settings → Signed-in devices: a plain name for each place you're logged in,
// from the browser's user agent. Rough on purpose: it only has to help you
// recognise your own phone or laptop. Pure (unit-tested).

export type DeviceKind = "phone" | "tablet" | "computer" | "unknown";
export type Device = { kind: DeviceKind; label: string };

const BROWSERS: [RegExp, string][] = [
  [/\bEdgA?\/|\bEdgiOS\//, "Edge"],
  [/\bSamsungBrowser\//, "Samsung Internet"],
  [/\bOPR\/|\bOPiOS\//, "Opera"],
  [/\bFirefox\/|\bFxiOS\//, "Firefox"],
  [/\bCriOS\/|\bChrome\//, "Chrome"],
  [/\bVersion\/[\d.]+.*Safari\//, "Safari"],
];

export function describeDevice(userAgent: string | null | undefined): Device {
  const ua = userAgent?.trim() ?? "";
  if (!ua) return { kind: "unknown", label: "Unknown device" };

  let os: string | null = null;
  let kind: DeviceKind = "computer";
  if (/\biPhone\b/.test(ua)) [os, kind] = ["iPhone", "phone"];
  else if (/\biPad\b/.test(ua)) [os, kind] = ["iPad", "tablet"];
  else if (/\bAndroid\b/.test(ua)) [os, kind] = ["Android", /\bMobile\b/.test(ua) ? "phone" : "tablet"];
  else if (/\bCrOS\b/.test(ua)) os = "Chromebook";
  else if (/\bWindows\b/.test(ua)) os = "Windows";
  else if (/\bMac OS X\b|\bMacintosh\b/.test(ua)) os = "Mac";
  else if (/\bLinux\b/.test(ua)) os = "Linux";

  const browser = BROWSERS.find(([re]) => re.test(ua))?.[1] ?? null;
  if (!os && !browser) return { kind: "unknown", label: "Unknown device" };
  if (!os) return { kind: "unknown", label: browser! };
  return { kind, label: browser ? `${browser} on ${os}` : os };
}

/** "Active today", "Active yesterday", "Last active 3 days ago", "Last active 4 Nov 2026" (sessions update about once a day) */
export function lastActiveLabel(when: Date, now: Date): string {
  const day = (d: Date) => Math.floor(d.getTime() / 86_400_000);
  const days = day(now) - day(when);
  if (days <= 0) return "Active today";
  if (days === 1) return "Active yesterday";
  if (days < 7) return `Last active ${days} days ago`;
  return `Last active ${when.getUTCDate()} ${when.toLocaleString("en-GB", { month: "short", timeZone: "UTC" })} ${when.getUTCFullYear()}`;
}
