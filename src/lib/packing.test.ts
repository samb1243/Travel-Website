import { describe, expect, it } from "vitest";
import { groupPacking, guessPackingCategory, mergeLines, nightsAway, packingProgress, suggestedPackingList } from "./packing";
import { readSavedPackingList } from "./validation/packing";

const find = (lines: ReturnType<typeof suggestedPackingList>, name: string) => lines.find((l) => l.name === name);

describe("suggestedPackingList", () => {
  it("has the basics for any trip", () => {
    const list = suggestedPackingList(["OTHER"], 4);
    expect(find(list, "Passport or ID card")).toMatchObject({ category: "DOCUMENTS", quantity: 1 });
    expect(find(list, "Phone and charger")).toBeTruthy();
    expect(find(list, "Hiking boots")).toBeUndefined();
  });

  it("scales everyday clothes with the trip, up to about a week's worth", () => {
    expect(find(suggestedPackingList(["CITY_BREAK"], 2), "Underwear")?.quantity).toBe(3);
    expect(find(suggestedPackingList(["CITY_BREAK"], 2), "T-shirts or tops")?.quantity).toBe(3);
    expect(find(suggestedPackingList(["BACKPACKING"], 30), "Underwear")?.quantity).toBe(8);
    expect(find(suggestedPackingList(["BACKPACKING"], 30), "T-shirts or tops")?.quantity).toBe(6);
    expect(find(suggestedPackingList(["BACKPACKING"], 30), "Travel wash or laundry sheets")).toBeTruthy();
    expect(find(suggestedPackingList(["BACKPACKING"], 5), "Travel wash or laundry sheets")).toBeUndefined();
  });

  it("adds extras for each type, once each", () => {
    const list = suggestedPackingList(["HIKING", "BEACH"], 6);
    expect(find(list, "Hiking boots")).toBeTruthy();
    expect(find(list, "Swimwear")?.quantity).toBe(2);
    expect(list.filter((l) => l.name === "Sun cream")).toHaveLength(1);
    expect(list.filter((l) => l.name === "Sun hat")).toHaveLength(1);
  });
});

describe("mergeLines", () => {
  it("merges the same thing typed differently, keeping the larger quantity", () => {
    expect(
      mergeLines([
        { name: "Socks", category: "CLOTHES", quantity: 3 },
        { name: "  socks ", category: "OTHER", quantity: 5 },
      ]),
    ).toEqual([{ name: "Socks", category: "CLOTHES", quantity: 5 }]);
  });
});

describe("guessPackingCategory", () => {
  it.each([
    ["Passport", "DOCUMENTS"],
    ["Rail pass", "DOCUMENTS"],
    ["Compass", "OTHER"],
    ["Laptop and charger", "ELECTRONICS"],
    ["Sun hat", "CLOTHES"],
    ["Sun cream", "TOILETRIES"],
    ["Earplugs", "HEALTH"],
    ["Tent", "GEAR"],
    ["Sleeping bag", "GEAR"],
    ["Hiking socks", "CLOTHES"],
    ["Snacks", "OTHER"],
  ] as const)("%s → %s", (name, category) => {
    expect(guessPackingCategory(name)).toBe(category);
  });
});

describe("helpers", () => {
  it("counts nights from the dates, or assumes a week", () => {
    expect(nightsAway("2027-04-09", "2027-04-12")).toBe(3);
    expect(nightsAway(null, "2027-04-12")).toBe(7);
  });

  it("groups by category in a fixed order and counts what's packed", () => {
    const items = [
      { name: "Tent", category: "GEAR" as const, packed: true },
      { name: "Passport", category: "DOCUMENTS" as const, packed: false },
    ];
    expect(groupPacking(items).map((g) => g.category)).toEqual(["DOCUMENTS", "GEAR"]);
    expect(packingProgress(items)).toEqual({ packed: 1, total: 2 });
  });

  it("only trusts a saved list in the expected shape", () => {
    expect(readSavedPackingList([{ name: "Socks", category: "CLOTHES", quantity: 3 }])).toHaveLength(1);
    expect(readSavedPackingList([{ name: "Socks", category: "SHOES", quantity: 3 }])).toEqual([]);
    expect(readSavedPackingList("nope")).toEqual([]);
    expect(readSavedPackingList(null)).toEqual([]);
  });
});
