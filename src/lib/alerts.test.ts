import { describe, expect, it } from "vitest";
import { alertRecipient, databaseDownEmail, describeError, errorAlertEmail, pageKind, problemKey, scrub, worthAnAlert } from "./alerts";

const now = new Date("2026-12-15T14:03:00Z");

describe("alertRecipient", () => {
  it("uses ALERT_EMAIL, then LEGAL_EMAIL", () => {
    expect(alertRecipient({ ALERT_EMAIL: " me@example.com ", LEGAL_EMAIL: "privacy@example.com" })).toBe("me@example.com");
    expect(alertRecipient({ LEGAL_EMAIL: "privacy@example.com" })).toBe("privacy@example.com");
    expect(alertRecipient({ ALERT_EMAIL: "not an email", LEGAL_EMAIL: "privacy@example.com" })).toBe("privacy@example.com");
  });

  it("sends nothing when off or not set up", () => {
    expect(alertRecipient({ ALERT_EMAIL: "off", LEGAL_EMAIL: "privacy@example.com" })).toBeNull();
    expect(alertRecipient({})).toBeNull();
  });
});

describe("what's worth an alert", () => {
  const worth = (message: string, name = "Error") => worthAnAlert(describeError(Object.assign(new Error(message), { name })));

  it("alerts for real faults", () => {
    expect(worth("Cannot read properties of undefined (reading 'title')", "TypeError")).toBe(true);
    expect(worth("Connection terminated due to connection timeout")).toBe(true);
    expect(worth("current transaction is aborted, commands ignored until end of transaction block")).toBe(true);
    expect(worthAnAlert(describeError("just a string"))).toBe(true);
  });

  it("skips visitors leaving, losing connection or having an old page open", () => {
    expect(worth("The operation was aborted", "AbortError")).toBe(false);
    expect(worth("read ECONNRESET")).toBe(false);
    expect(worth('Failed to find Server Action "40ab". This request might be from an older or newer deployment.')).toBe(false);
    expect(worth("Failed to load chunk /_next/static/chunks/abc.js", "ChunkLoadError")).toBe(false);
    expect(worth("Failed to fetch", "TypeError")).toBe(false);
  });
});

describe("personal details stay out", () => {
  it("takes out emails, links, database addresses and long ids", () => {
    const out = scrub(
      "Key (email)=(sam@example.com) failed for postgresql://user:secret@host/db at https://www.wayfold.site/f/Ab3kT9 in trip cm4x8k2p90001abcd1234efgh",
    );
    expect(out).not.toMatch(/sam@|secret|Ab3kT9|cm4x8k2p9/);
    expect(out).toContain("[email]");
    expect(out).toContain("[link]");
    expect(out).toContain("[id]");
  });

  it("keeps the kind of page, not which one", () => {
    expect(pageKind("/trips/cm4x8k2p90001abcd1234efgh/map")).toBe("/trips/[…]/map");
    expect(pageKind("/t/lisbon")).toBe("/t/[…]");
    expect(pageKind("/f/secret?x=1")).toBe("/f/[…]");
    expect(pageKind("/explore")).toBe("/explore");
    expect(pageKind("/")).toBe("/");
  });

  it("keeps the names of the site's own scripts and error codes, which help find the fault", () => {
    const e = describeError(Object.assign(new Error("Invalid query"), { code: "P2002" }));
    const stack = "Error: x\n    at aE (https://www.wayfold.site/_next/static/chunks/0q7ab.js:1:24293)";
    const { text } = errorAlertEmail({ ...e, stack }, { where: "/explore", doing: "showing a page" }, now);
    expect(text).toContain("at aE (_next/static/chunks/0q7ab.js:1:24293)");
    expect(text).toContain("Error (P2002): Invalid query");
  });

  it("applies to the whole email", () => {
    const e = describeError(Object.assign(new Error("No access for sam@example.com"), { digest: "123456789" }));
    const mail = errorAlertEmail({ ...e, stack: "Error: x\n    at trip (https://www.wayfold.site/f/Ab3kT9:1:2)" }, { where: "/f/[token]", doing: "showing a page" }, now);
    expect(mail.subject).toBe("Wayfold error on /f/[token]");
    expect(mail.text).not.toMatch(/sam@|Ab3kT9/);
    expect(mail.text).toContain("Reference: 123456789");
    expect(mail.text).toContain("15 December 2026");
  });
});

it("treats the same fault with different numbers as one problem", () => {
  const key = (m: string, where = "/x") => problemKey(describeError(new Error(m)), where);
  expect(key("Timed out after 5001ms")).toBe(key("Timed out after 4987ms"));
  expect(key("Timed out after 5001ms")).not.toBe(key("Timed out after 5001ms", "/y"));
});

it("words the database alert the same every time", () => {
  expect(databaseDownEmail("https://a.test")).toEqual(databaseDownEmail("https://a.test"));
});
