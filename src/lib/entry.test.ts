import { describe, expect, it } from "vitest";
import { adviceFor, COUNTRY_CODES, countryName, isCountryCode, OFFICIAL_ADVICE, tripCountries } from "./entry";

describe("entry", () => {
  it("lists the trip's countries once each, in route order", () => {
    expect(
      tripCountries([
        { countryCode: "NL", country: "Netherlands" },
        { countryCode: "de", country: "Germany" },
        { countryCode: "NL", country: "Netherlands" },
        { countryCode: null },
        { countryCode: "ZZ" },
      ]),
    ).toEqual([
      { code: "NL", name: "Netherlands" },
      { code: "DE", name: "Germany" },
    ]);
  });

  it("links to your own government's advice, never claiming the rules", () => {
    expect(adviceFor("GB", "CZ")).toMatchObject({ kind: "official", url: "https://www.gov.uk/foreign-travel-advice" });
    expect(adviceFor("gb", "GB")).toEqual({ kind: "home" });
    expect(adviceFor("BR", "CZ")).toEqual({ kind: "none" });
    expect(adviceFor(null, "CZ")).toEqual({ kind: "none" });
  });

  it("only uses https links to official sources, for real countries", () => {
    for (const [code, a] of Object.entries(OFFICIAL_ADVICE)) {
      expect(isCountryCode(code)).toBe(true);
      expect(a.url.startsWith("https://")).toBe(true);
    }
  });

  it("knows country codes and names them", () => {
    expect(COUNTRY_CODES).toHaveLength(new Set(COUNTRY_CODES).size);
    expect(isCountryCode("cz")).toBe(true);
    expect(isCountryCode("ZZ")).toBe(false);
    expect(countryName("CZ")).toMatch(/Czech/);
  });
});
