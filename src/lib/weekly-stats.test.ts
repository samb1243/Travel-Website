import { describe, expect, it } from "vitest";
import { statsRecipient, weeklyStatsEmail, weekToReport } from "./weekly-stats";

describe("weekToReport", () => {
  it("is the Monday to Sunday just gone, on Mondays", () => {
    expect(weekToReport(new Date("2026-12-21T07:42:00Z"))).toEqual({
      from: new Date("2026-12-14T00:00:00Z"),
      until: new Date("2026-12-21T00:00:00Z"),
    });
  });

  it("is nothing on any other day", () => {
    for (const d of ["20", "22", "23", "24", "25", "26"]) expect(weekToReport(new Date(`2026-12-${d}T07:00:00Z`))).toBeNull();
  });
});

describe("statsRecipient", () => {
  it("is the error alerts' inbox, and can be switched off on its own", () => {
    expect(statsRecipient({ LEGAL_EMAIL: "me@example.com" })).toBe("me@example.com");
    expect(statsRecipient({ LEGAL_EMAIL: "me@example.com", WEEKLY_STATS: " Off " })).toBeNull();
    expect(statsRecipient({})).toBeNull();
  });
});

it("writes the email", () => {
  const stats = { accounts: 1204, newAccounts: 1, newAccountsBefore: 3, accountsWithTrips: 900, trips: 2100, newTrips: 12, publicTrips: 40 };
  const { subject, text } = weeklyStatsEmail(stats, new Date("2026-12-28T00:00:00Z"));
  expect(subject).toBe("Wayfold last week: 1 new account, 1,204 in total");
  expect(text).toContain("from 28 December 2026 to 3 January 2027");
  expect(text).toContain("New last week: 1 (3 the week before)");
  expect(text).toContain("Shared publicly: 40");
});
