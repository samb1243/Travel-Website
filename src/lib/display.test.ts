import { describe, expect, it } from "vitest";
import { cleanDisplayPrefs, formatClock, formatDistance, formatHhmm, formatTemp, tempUnit } from "./display";
import { formatItemWhen } from "./format";

const at = (h: number, m: number) => new Date(Date.UTC(2027, 1, 4, h, m));

describe("times", () => {
  it("are 24-hour unless you pick 12-hour", () => {
    expect(formatClock(at(18, 40))).toBe("18:40");
    expect(formatClock(at(7, 5))).toBe("07:05");
    expect(formatClock(at(18, 40), { hour12: true })).toBe("6:40 pm");
    expect(formatClock(at(0, 15), { hour12: true })).toBe("12:15 am");
    expect(formatClock(at(12, 0), { hour12: true })).toBe("12:00 pm");
  });

  it("format itinerary times the same way", () => {
    expect(formatHhmm("18:40")).toBe("18:40");
    expect(formatHhmm("18:40", { hour12: true })).toBe("6:40 pm");
    expect(formatHhmm("nonsense", { hour12: true })).toBe("nonsense");
  });

  it("carry through to when a booking happens", () => {
    const when = formatItemWhen("2027-02-04T18:40:00.000Z", "2027-02-05T07:15:00.000Z", false, { hour12: true });
    expect(when).toBe("Thu 4 Feb · 6:40 pm → Fri 5 Feb · 7:15 am");
    expect(formatItemWhen("2027-02-06T09:00:00.000Z", "2027-02-06T13:00:00.000Z", false, { hour12: true })).toBe("Sat 6 Feb · 9:00 am–1:00 pm");
  });
});

describe("distances and temperatures", () => {
  it("are km and °C unless you pick miles and °F", () => {
    expect(formatDistance(1234.4)).toBe("1,234 km");
    expect(formatDistance(1234.4, { imperial: true })).toBe("767 miles");
    expect(formatDistance(1.5, { imperial: true })).toBe("1 mile");
    expect(`${formatTemp(22)}${tempUnit()}`).toBe("22°C");
    expect(`${formatTemp(22, { imperial: true })}${tempUnit({ imperial: true })}`).toBe("72°F");
    expect(formatTemp(-40, { imperial: true })).toBe("-40°");
  });
});

describe("cleanDisplayPrefs", () => {
  it("keeps only real true values", () => {
    expect(cleanDisplayPrefs({ hour12: true, imperial: "yes", extra: 1 })).toEqual({ hour12: true, imperial: false });
    expect(cleanDisplayPrefs(null)).toEqual({ hour12: false, imperial: false });
    expect(cleanDisplayPrefs("x")).toEqual({ hour12: false, imperial: false });
  });
});
