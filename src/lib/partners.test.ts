import { describe, expect, it } from "vitest";
import { esimLinkFor, fillTemplate, partnerConfigFrom, partnerLabel, partnerLinkFor, showPartnerLink, slugify } from "./partners";

const today = "2027-01-10";
const lisbon = { name: "Lisbon", country: "Portugal", arriveOn: "2027-05-01", departOn: "2027-05-04" };
const item = (over: Partial<Parameters<typeof partnerLinkFor>[0]> = {}) => ({
  category: "ACCOMMODATION",
  startAt: null,
  endAt: null,
  fromPlace: null,
  toPlace: null,
  ...over,
});

describe("partnerConfigFrom", () => {
  it("has plain Booking.com and GetYourGuide searches by default", () => {
    const c = partnerConfigFrom({});
    expect(c.stays?.name).toBe("Booking.com");
    expect(c.stays?.template).not.toContain("aid=");
    expect(c.activities?.name).toBe("GetYourGuide");
    expect(c.flights).toBeUndefined();
    expect(c.esim).toBeUndefined();
  });

  it("adds partner ids when set", () => {
    const c = partnerConfigFrom({ BOOKING_AFFILIATE_ID: "123456", GETYOURGUIDE_PARTNER_ID: "ABC" });
    expect(c.stays?.template).toContain("&aid=123456");
    expect(c.activities?.template).toContain("&partner_id=ABC");
  });

  it("takes other partners from PARTNER_<KIND>_URL, naming them by host if no name is given", () => {
    const c = partnerConfigFrom({
      PARTNER_FLIGHTS_URL: "https://flights.example/search?from={from}&to={to}",
      PARTNER_FLIGHTS_NAME: "Example Flights",
      PARTNER_ESIM_URL: "https://www.esims.example/{countrySlug}-esim",
    });
    expect(c.flights).toEqual({ name: "Example Flights", template: "https://flights.example/search?from={from}&to={to}" });
    expect(c.esim?.name).toBe("esims.example");
  });

  it("ignores addresses that aren't https, and can turn one kind or all off", () => {
    expect(partnerConfigFrom({ PARTNER_FLIGHTS_URL: "javascript:alert(1)" }).flights).toBeUndefined();
    expect(partnerConfigFrom({ PARTNER_FLIGHTS_URL: "http://x.example/{to}" }).flights).toBeUndefined();
    expect(partnerConfigFrom({ PARTNER_STAYS_URL: "off" }).stays).toBeUndefined();
    expect(partnerConfigFrom({ PARTNER_LINKS: "off", PARTNER_ESIM_URL: "https://e.example/{countrySlug}" })).toEqual({});
  });
});

describe("fillTemplate", () => {
  it("encodes values and drops empty query parameters", () => {
    expect(fillTemplate("https://x.example/s?q={place}&d={start}", { place: "São Paulo & co", start: null })).toBe(
      "https://x.example/s?q=S%C3%A3o+Paulo+%26+co",
    );
  });

  it("gives no link when a placeholder in the path is empty", () => {
    expect(fillTemplate("https://x.example/{countrySlug}-esim", { countrySlug: "" })).toBeNull();
    expect(fillTemplate("https://x.example/{countrySlug}-esim", { countrySlug: "japan" })).toBe("https://x.example/japan-esim");
  });

  it("can't be turned into another kind of link by a value", () => {
    expect(fillTemplate("https://x.example/s?q={place}", { place: "a/../../evil?x=1" })).toBe(
      "https://x.example/s?q=a%2F..%2F..%2Fevil%3Fx%3D1",
    );
  });
});

describe("partnerLinkFor", () => {
  const config = partnerConfigFrom({ BOOKING_AFFILIATE_ID: "42" });

  it("searches stays in the stop's place for its nights", () => {
    const l = partnerLinkFor(item(), lisbon, config, today)!;
    expect(l.kind).toBe("stays");
    expect(partnerLabel(l)).toBe("Find stays on Booking.com");
    const url = new URL(l.href);
    expect(url.searchParams.get("ss")).toBe("Lisbon, Portugal");
    expect(url.searchParams.get("checkin")).toBe("2027-05-01");
    expect(url.searchParams.get("checkout")).toBe("2027-05-04");
    expect(url.searchParams.get("aid")).toBe("42");
  });

  it("uses the stay's own dates over the stop's", () => {
    const l = partnerLinkFor(item({ startAt: "2027-05-02T15:00:00.000Z", endAt: "2027-05-03T11:00:00.000Z" }), lisbon, config, today)!;
    const url = new URL(l.href);
    expect([url.searchParams.get("checkin"), url.searchParams.get("checkout")]).toEqual(["2027-05-02", "2027-05-03"]);
  });

  it("leaves out dates that have passed, or without a check-out", () => {
    const past = partnerLinkFor(item(), { ...lisbon, arriveOn: "2027-01-01" }, config, today)!;
    expect(new URL(past.href).searchParams.has("checkin")).toBe(false);
    const noEnd = partnerLinkFor(item(), { ...lisbon, departOn: null }, config, today)!;
    expect(new URL(noEnd.href).searchParams.has("checkin")).toBe(false);
    expect(new URL(noEnd.href).searchParams.get("ss")).toBe("Lisbon, Portugal");
  });

  it("finds things to do in the place", () => {
    const l = partnerLinkFor(item({ category: "ACTIVITY" }), lisbon, config, today)!;
    expect(partnerLabel(l)).toBe("Find things to do on GetYourGuide");
    expect(new URL(l.href).searchParams.get("q")).toBe("Lisbon, Portugal");
  });

  it("has nothing to search for trip-wide stays, food, gear, or kinds with no partner", () => {
    expect(partnerLinkFor(item(), null, config, today)).toBeNull();
    expect(partnerLinkFor(item({ category: "FOOD" }), lisbon, config, today)).toBeNull();
    expect(partnerLinkFor(item({ category: "GEAR" }), lisbon, config, today)).toBeNull();
    expect(partnerLinkFor(item({ category: "FLIGHT" }), lisbon, config, today)).toBeNull();
  });

  it("searches flights and transport from → to, heading to the stop if no destination is given", () => {
    const c = partnerConfigFrom({ PARTNER_TRANSPORT_URL: "https://rail.example/{from}/{to}?date={start}", PARTNER_TRANSPORT_NAME: "Rail Co" });
    const l = partnerLinkFor(item({ category: "TRANSPORT", fromPlace: "Porto", startAt: "2027-05-01T09:00:00.000Z" }), lisbon, c, today)!;
    expect(l.href).toBe("https://rail.example/Porto/Lisbon?date=2027-05-01");
    expect(partnerLabel(l)).toBe("Find trains and buses on Rail Co");
    // Nowhere to come from: no link
    expect(partnerLinkFor(item({ category: "TRANSPORT" }), lisbon, c, today)).toBeNull();
  });
});

describe("showPartnerLink", () => {
  it("only while still to book, and not when there's already a booking link", () => {
    expect(showPartnerLink({ status: "TO_BOOK", links: [] })).toBe(true);
    expect(showPartnerLink({ status: "TO_BOOK", links: [{ kind: "INFO" }] })).toBe(true);
    expect(showPartnerLink({ status: "TO_BOOK", links: [{ kind: "BOOKING" }] })).toBe(false);
    expect(showPartnerLink({ status: "BOOKED", links: [] })).toBe(false);
    expect(showPartnerLink({ status: null, links: [] })).toBe(false);
  });
});

describe("esimLinkFor", () => {
  it("needs an eSIM partner", () => {
    expect(esimLinkFor({ code: "PT", name: "Portugal" }, partnerConfigFrom({}))).toBeNull();
  });

  it("fills the country's name, code or slug", () => {
    const c = partnerConfigFrom({ PARTNER_ESIM_URL: "https://esims.example/{countrySlug}-esim?cc={countryCode}", PARTNER_ESIM_NAME: "eSIMs" });
    const l = esimLinkFor({ code: "CI", name: "Côte d'Ivoire" }, c)!;
    expect(l.href).toBe("https://esims.example/cote-d-ivoire-esim?cc=ci");
    expect(partnerLabel(l)).toBe("Get an eSIM on eSIMs");
  });

  it("slugifies country names", () => {
    expect(slugify("United Kingdom")).toBe("united-kingdom");
    expect(slugify("  São Tomé & Príncipe ")).toBe("sao-tome-principe");
  });
});
