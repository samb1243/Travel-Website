import { describe, expect, it } from "vitest";
import { activityDigestEmail, activityLine, DIGEST_MAX_LINES } from "./activity-email";

const ev = (actorName: string, subject = "Ferry") => ({ kind: "ITEM_STATUS" as const, subject, detail: { status: "BOOKED" as const }, actorName });

describe("activity email", () => {
  it("writes each change as a sentence", () => {
    expect(activityLine(ev("Sophie Martin"))).toBe("Sophie marked Ferry as booked");
    expect(activityLine({ kind: "COMMENTED", subject: "Eurostar", detail: { text: "Seats?" }, actorName: "Ben" })).toBe("Ben commented on Eurostar: “Seats?”");
    expect(activityLine({ kind: "ROUTE_REORDERED", subject: null, detail: null, actorName: null })).toBe("Someone changed the order of the stops");
  });

  it("names who changed things in the subject", () => {
    const base = { name: "Lukas", tripTitle: "Rail trip", tripUrl: "https://x/trips/1", unsubscribeUrl: "https://x/unsubscribe?u=1" };
    expect(activityDigestEmail({ ...base, events: [ev("Sophie Martin")] }).subject).toBe("Sophie updated Rail trip");
    expect(activityDigestEmail({ ...base, events: [ev("Sophie"), ev("Ben")] }).subject).toBe("Sophie and Ben updated Rail trip");
    expect(activityDigestEmail({ ...base, events: [ev("Sophie"), ev("Ben"), ev("Aiko")] }).subject).toBe("Sophie and 2 others updated Rail trip");
  });

  it("keeps long days short, newest last, with a link and a way to stop", () => {
    const events = Array.from({ length: DIGEST_MAX_LINES + 5 }, (_, i) => ev("Sophie", `Thing ${i}`));
    const { text } = activityDigestEmail({ name: "Lukas", tripTitle: "Rail trip", tripUrl: "https://x/trips/1", unsubscribeUrl: "https://x/u", events });
    expect(text).toContain("25 changes");
    expect(text).toContain("…and 5 earlier changes");
    expect(text).not.toContain("Thing 4 ");
    expect(text).toContain(`Thing ${DIGEST_MAX_LINES + 4}`);
    expect(text).toContain("https://x/trips/1");
    expect(text).toContain("Stop these emails: https://x/u");
  });
});
