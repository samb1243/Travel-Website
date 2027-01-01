import { describe, expect, it } from "vitest";
import { EXAMPLE_TRIPS } from "../../prisma/examples-data";
import { makeTripSlug } from "./slug";

// The example trips are typed in by hand, so check what's easy to get wrong.

const DAY = 24 * 60 * 60 * 1000;
const lastDay = (t: (typeof EXAMPLE_TRIPS)[number]) => (Date.parse(t.endDate) - Date.parse(t.startDate)) / DAY;
const all = EXAMPLE_TRIPS.map((t) => [t.title, t] as const);
/** The ones that promise a full plan with links for booking it */
const bookable = all.filter(([, t]) => t.stops.some((s) => s.items?.some((i) => i.links?.some((l) => l.kind === "BOOKING"))));

describe("example trips", () => {
  it("have different links and titles", () => {
    expect(new Set(EXAMPLE_TRIPS.map((t) => t.title)).size).toBe(EXAMPLE_TRIPS.length);
    expect(new Set(EXAMPLE_TRIPS.map((t) => makeTripSlug(t.title, t.slugSuffix))).size).toBe(EXAMPLE_TRIPS.length);
  });

  it.each(all)("%s: public, with stops and things inside its dates and in order", (_, t) => {
    expect(t.visibility).toBe("PUBLIC");
    expect(t.coverImageUrl).toMatch(/^https:\/\/images\.unsplash\.com\/photo-/);
    const end = lastDay(t);
    t.stops.forEach((s, i) => {
      expect(s.days[0], s.name).toBeGreaterThanOrEqual(i ? t.stops[i - 1].days[1] : 0);
      expect(s.days[1], s.name).toBeGreaterThanOrEqual(s.days[0]);
      expect(s.days[1], s.name).toBeLessThanOrEqual(end);
    });
    for (const item of [...(t.items ?? []), ...t.stops.flatMap((s) => s.items ?? [])]) {
      if (!item.start) continue;
      expect(item.start[0], item.title).toBeGreaterThanOrEqual(0);
      expect((item.end ?? item.start)[0], item.title).toBeLessThanOrEqual(end);
    }
  });

  it("has five trips that can be booked from their links", () => {
    expect(bookable).toHaveLength(5);
  });

  it.each(bookable)("%s: something on every day, a bed every night, and a link for everything to book", (_, t) => {
    const end = lastDay(t);
    const items = [...(t.items ?? []), ...t.stops.flatMap((s) => s.items ?? [])];

    // A day's plan is more than the hotel and the hire car carrying on
    const busy = new Set<number>();
    const nights = new Set<number>();
    for (const i of items) {
      if (!i.start) continue;
      const [from, to] = [i.start[0], (i.end ?? i.start)[0]];
      if (i.category !== "ACCOMMODATION" && !/^Car hire/.test(i.title)) for (let d = from; d <= to; d++) busy.add(d);
      // A bed, or a night on a plane, train, boat or in a desert camp
      for (let d = from; d < to; d++) if (!/^Car hire/.test(i.title)) nights.add(d);
    }
    for (let d = 0; d <= end; d++) expect(busy.has(d), `day ${d}`).toBe(true);
    const homeBound = items.filter((i) => i.category === "FLIGHT").map((i) => i.start![0]).sort((a, b) => b - a)[0];
    for (let d = 0; d < homeBound; d++) expect(nights.has(d), `night ${d}`).toBe(true);

    const unlinked = items.filter((i) => i.status === "TO_BOOK" && !i.links?.length).map((i) => i.title);
    // Meals anywhere, and a lift the cruise or hotel arranges
    expect(unlinked.filter((title) => !/^(Dinner|Transfer)/.test(title))).toEqual([]);
    for (const l of items.flatMap((i) => i.links ?? [])) {
      expect(l.url).toMatch(/^https:\/\//);
      expect(l.label).toBeTruthy();
    }
  });
});
