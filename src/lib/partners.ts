// Partner (affiliate) links: on things still to book, a search on a partner site
// for the right place and dates. If the traveller books through one, Tripster
// may earn a commission; it costs them nothing. Links are built only from the
// trip's place names and dates: nothing personal goes into them.
// Pure (unit-tested); the settings come from the environment (see .env.example).

export type PartnerKind = "stays" | "activities" | "flights" | "transport" | "esim";

/** A partner site: its name, and a search address with {placeholders} */
export type PartnerSite = { name: string; template: string };
export type PartnerConfig = Partial<Record<PartnerKind, PartnerSite>>;

export type PartnerLink = { kind: PartnerKind; partner: string; label: string; href: string };

const LABELS: Record<PartnerKind, string> = {
  stays: "Find stays",
  activities: "Find things to do",
  flights: "Find flights",
  transport: "Find trains and buses",
  esim: "Get an eSIM",
};
export const partnerLabel = (l: PartnerLink) => `${l.label} on ${l.partner}`;

type Env = Record<string, string | undefined>;

/**
 * Which partners to use. Stays and things to do work out of the box as plain
 * searches on Booking.com and GetYourGuide (they earn once your partner ids are
 * set); any kind can point at another site, e.g. a Travelpayouts link, with
 * PARTNER_<KIND>_URL and PARTNER_<KIND>_NAME. PARTNER_LINKS=off hides them all.
 */
export function partnerConfigFrom(env: Env): PartnerConfig {
  if (env.PARTNER_LINKS?.trim().toLowerCase() === "off") return {};
  const aid = env.BOOKING_AFFILIATE_ID?.trim();
  const gyg = env.GETYOURGUIDE_PARTNER_ID?.trim();
  const config: PartnerConfig = {
    stays: {
      name: "Booking.com",
      template: `https://www.booking.com/searchresults.html?ss={place}&checkin={start}&checkout={end}${aid ? `&aid=${encodeURIComponent(aid)}` : ""}`,
    },
    activities: {
      name: "GetYourGuide",
      template: `https://www.getyourguide.com/s/?q={place}${gyg ? `&partner_id=${encodeURIComponent(gyg)}` : ""}`,
    },
  };
  for (const kind of Object.keys(LABELS) as PartnerKind[]) {
    const template = env[`PARTNER_${kind.toUpperCase()}_URL`]?.trim();
    if (!template) continue;
    if (template.toLowerCase() === "off") {
      delete config[kind];
      continue;
    }
    if (!template.startsWith("https://")) continue;
    let name = env[`PARTNER_${kind.toUpperCase()}_NAME`]?.trim();
    if (!name) {
      try {
        name = new URL(template.replace(/\{\w+\}/g, "x")).hostname.replace(/^www\./, "");
      } catch {
        continue;
      }
    }
    config[kind] = { name, template };
  }
  return config;
}

/** "Côte d'Ivoire" → "cote-d-ivoire", for sites with one page per country */
export const slugify = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/**
 * Fills a template. Values are URL-encoded. A placeholder in the address's path
 * with nothing to fill it means no link; empty query parameters are dropped.
 */
export function fillTemplate(template: string, values: Record<string, string | null | undefined>): string | null {
  const queryStart = template.indexOf("?");
  const path = queryStart === -1 ? template : template.slice(0, queryStart);
  for (const [, key] of path.matchAll(/\{(\w+)\}/g)) if (!values[key]) return null;

  const filled = template.replace(/\{(\w+)\}/g, (_, key: string) => encodeURIComponent(values[key] ?? ""));
  let url: URL;
  try {
    url = new URL(filled);
  } catch {
    return null;
  }
  if (url.protocol !== "https:") return null;
  for (const [k, v] of [...url.searchParams]) if (v === "") url.searchParams.delete(k);
  return url.toString();
}

const KIND_FOR_CATEGORY: Partial<Record<string, PartnerKind>> = {
  ACCOMMODATION: "stays",
  ACTIVITY: "activities",
  FLIGHT: "flights",
  TRANSPORT: "transport",
};

type ItemLike = {
  category: string;
  startAt: string | null;
  endAt: string | null;
  fromPlace: string | null;
  toPlace: string | null;
};
type StopLike = { name: string; country: string | null; arriveOn: string | null; departOn: string | null } | null;

/**
 * The partner search for an item, whatever its status (the page shows it only
 * while the item is still to book; see showPartnerLink). Dates in the past are
 * left out, since partner sites reject them.
 */
export function partnerLinkFor(item: ItemLike, stop: StopLike, config: PartnerConfig, today: string): PartnerLink | null {
  const kind = KIND_FOR_CATEGORY[item.category];
  const site = kind && config[kind];
  if (!kind || !site) return null;

  let start = item.startAt?.slice(0, 10) ?? stop?.arriveOn ?? null;
  let end = item.endAt?.slice(0, 10) ?? (kind === "stays" ? (stop?.departOn ?? null) : null);
  if (start && start < today) start = end = null;
  if (start && end && end <= start) end = null;
  if (kind === "stays" && !(start && end)) start = end = null;

  const city = stop?.name ?? null;
  const href = fillTemplate(site.template, {
    place: city ? [city, stop?.country].filter(Boolean).join(", ") : null,
    city,
    country: stop?.country ?? null,
    from: item.fromPlace,
    to: item.toPlace ?? (kind === "flights" || kind === "transport" ? city : null),
    start,
    end,
  });
  // Stays and things to do need somewhere to search
  if (!href || ((kind === "stays" || kind === "activities") && !city)) return null;
  return { kind, partner: site.name, label: LABELS[kind], href };
}

/** Only while it's still to book, and only if they haven't added their own booking link */
export const showPartnerLink = (item: { status: string | null; links: { kind: string }[] }) =>
  item.status === "TO_BOOK" && !item.links.some((l) => l.kind === "BOOKING");

/** An eSIM for a country on the trip, if an eSIM partner is set up */
export function esimLinkFor(country: { code: string; name: string }, config: PartnerConfig): PartnerLink | null {
  const site = config.esim;
  if (!site) return null;
  const href = fillTemplate(site.template, {
    country: country.name,
    countryCode: country.code.toLowerCase(),
    countrySlug: slugify(country.name),
  });
  return href ? { kind: "esim", partner: site.name, label: LABELS.esim, href } : null;
}
