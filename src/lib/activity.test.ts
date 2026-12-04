import { describe, expect, it } from "vitest";
import { describeActivity, snippet, unseenCount } from "./activity";

describe("describeActivity", () => {
  it("reads naturally, with the thing it's about separate", () => {
    expect(describeActivity({ kind: "ITEM_STATUS", subject: "Ferry to Cacilhas", detail: { status: "BOOKED" } })).toEqual([
      "marked",
      "Ferry to Cacilhas",
      "as booked",
    ]);
    expect(describeActivity({ kind: "ITEM_PAYMENT", subject: "Hostel", detail: { payment: "PAID" } })).toEqual(["marked", "Hostel", "as paid"]);
    expect(describeActivity({ kind: "STOP_ADDED", subject: "Prague", detail: null })).toEqual(["added the stop", "Prague", ""]);
    expect(describeActivity({ kind: "VISIBILITY_CHANGED", subject: null, detail: { visibility: "PUBLIC" } })[0]).toBe("made the trip public");
    expect(describeActivity({ kind: "COMMENTED", subject: "Eurostar", detail: { text: "Seats?" } })).toEqual(["commented on", "Eurostar", ": “Seats?”"]);
    expect(describeActivity({ kind: "PACKING_BRINGING", subject: "Tent", detail: { bringer: "Ben" } })).toEqual(["said", "Tent", "is brought by Ben"]);
    expect(describeActivity({ kind: "SPENDING_ADDED", subject: "Lunch", detail: { amount: "€12.50" } })[0]).toBe("added spending of €12.50:");
  });
});

describe("helpers", () => {
  it("keeps the start of a comment on one line", () => {
    expect(snippet("Hello\n\n  there")).toBe("Hello there");
    expect(snippet("x".repeat(100), 10)).toBe(`${"x".repeat(9)}…`);
  });

  it("counts only other people's changes since you last looked", () => {
    const events = [
      { actorId: "me", createdAt: "2026-12-04T10:00:00.000Z" },
      { actorId: "ben", createdAt: "2026-12-04T09:00:00.000Z" },
      { actorId: "ben", createdAt: "2026-12-03T09:00:00.000Z" },
    ];
    expect(unseenCount(events, "me", "2026-12-04T00:00:00.000Z")).toBe(1);
    expect(unseenCount(events, "me", null)).toBe(2);
  });
});
