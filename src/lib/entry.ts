// Entry requirements, without claiming them: Tripster never says whether you
// need a visa (rules change and depend on your passport). It links to your own
// government's official travel advice for each country on the trip, and gives
// you a checklist and notes to fill in from it. Pure (unit-tested).

/** ISO 3166-1 alpha-2 codes of countries and territories, for "Passport country" */
export const COUNTRY_CODES = (
  "AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ " +
  "CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR " +
  "GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP " +
  "KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT " +
  "MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW " +
  "SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG " +
  "UM US UY UZ VA VC VE VG VI VN VU WF WS XK YE YT ZA ZM ZW"
).split(" ");

const names = new Intl.DisplayNames(["en"], { type: "region" });
export const countryName = (code: string) => {
  try {
    return names.of(code.toUpperCase()) ?? code;
  } catch {
    return code;
  }
};

export const isCountryCode = (v: unknown): v is string => typeof v === "string" && COUNTRY_CODES.includes(v.toUpperCase());

/** Things to check for each country, in order. Ticks are stored by key. */
export const ENTRY_CHECKS = [
  { key: "passport", label: "Passport valid long enough, with blank pages", hint: "Many countries want 3–6 months left after you leave." },
  { key: "visa", label: "Visa, e-visa or travel authorisation sorted (if needed)", hint: "Including online pre-registration schemes." },
  { key: "health", label: "Vaccinations and health rules checked", hint: "Some need proof of vaccination, e.g. yellow fever." },
  { key: "arrival", label: "Arrival forms, customs and money rules checked", hint: "Landing cards, cash limits, what you can't bring in." },
] as const;
export type EntryCheckKey = (typeof ENTRY_CHECKS)[number]["key"];
export const ENTRY_CHECK_KEYS = ENTRY_CHECKS.map((c) => c.key) as [EntryCheckKey, ...EntryCheckKey[]];

/**
 * Official foreign-travel advice for people travelling on each country's
 * passport: the government's own index of destinations, where you pick the
 * country. (Index pages, not guessed deep links, so they don't break.)
 */
export const OFFICIAL_ADVICE: Record<string, { name: string; url: string }> = {
  GB: { name: "GOV.UK foreign travel advice", url: "https://www.gov.uk/foreign-travel-advice" },
  US: { name: "US State Department travel advisories", url: "https://travel.state.gov/content/travel/en/traveladvisories/traveladvisories.html" },
  CA: { name: "Government of Canada travel advice", url: "https://travel.gc.ca/travelling/advisories" },
  AU: { name: "Smartraveller (Australian Government)", url: "https://www.smartraveller.gov.au/destinations" },
  NZ: { name: "SafeTravel (New Zealand Government)", url: "https://www.safetravel.govt.nz/destinations" },
  IE: { name: "Department of Foreign Affairs (Ireland) travel advice", url: "https://www.ireland.ie/en/dfa/overseas-travel/advice/" },
  DE: { name: "Auswärtiges Amt: Reise- und Sicherheitshinweise", url: "https://www.auswaertiges-amt.de/de/ReiseUndSicherheit/reise-und-sicherheitshinweise" },
  FR: { name: "France Diplomatie: Conseils aux voyageurs", url: "https://www.diplomatie.gouv.fr/fr/conseils-aux-voyageurs/conseils-par-pays-destination/" },
  NL: { name: "Nederland Wereldwijd: Reisadvies", url: "https://www.nederlandwereldwijd.nl/reisadvies" },
};

/** The countries a trip goes to, in route order, once each */
export function tripCountries(stops: { countryCode: string | null; country?: string | null }[]): { code: string; name: string }[] {
  const seen = new Set<string>();
  const out: { code: string; name: string }[] = [];
  for (const s of stops) {
    const code = s.countryCode?.toUpperCase();
    if (!code || seen.has(code) || !isCountryCode(code)) continue;
    seen.add(code);
    out.push({ code, name: s.country || countryName(code) });
  }
  return out;
}

/** What to say about one destination for someone on this passport */
export function adviceFor(passport: string | null, destination: string): { kind: "home" } | { kind: "official"; name: string; url: string } | { kind: "none" } {
  if (passport && passport.toUpperCase() === destination.toUpperCase()) return { kind: "home" };
  const official = passport ? OFFICIAL_ADVICE[passport.toUpperCase()] : undefined;
  return official ? { kind: "official", ...official } : { kind: "none" };
}

export const MAX_ENTRY_NOTES = 2000;
