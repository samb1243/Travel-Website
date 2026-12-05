// "Support Tripster": an optional tip link to a page you set up yourself (Ko-fi,
// Buy Me a Coffee, a Stripe payment link...). Tips are voluntary and unlock
// nothing; the payment happens on that site, so Tripster never sees card
// details. Hidden until SUPPORT_URL is set. Pure (unit-tested).

type Env = Record<string, string | undefined>;

export type SupportLink = { href: string; via: string };

const KNOWN: [RegExp, string][] = [
  [/(^|\.)ko-fi\.com$/, "Ko-fi"],
  [/(^|\.)buymeacoffee\.com$/, "Buy Me a Coffee"],
  [/^(buy|donate)\.stripe\.com$/, "Stripe"],
  [/(^|\.)patreon\.com$/, "Patreon"],
  [/(^|\.)github\.com$/, "GitHub Sponsors"],
  [/(^|\.)paypal\.(com|me)$/, "PayPal"],
];

export function supportLinkFrom(env: Env): SupportLink | null {
  const raw = env.SUPPORT_URL?.trim();
  if (!raw) return null;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.username || url.password) return null;
  const host = url.hostname.toLowerCase();
  const via = env.SUPPORT_NAME?.trim() || KNOWN.find(([re]) => re.test(host))?.[1] || host.replace(/^www\./, "");
  return { href: url.toString(), via };
}
