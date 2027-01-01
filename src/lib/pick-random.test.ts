import { describe, expect, it } from "vitest";
import { pickRandom } from "./pick-random";

describe("pickRandom", () => {
  const list = ["a", "b", "c", "d", "e"];

  it("picks different items and leaves the list alone", () => {
    for (let i = 0; i < 50; i++) {
      const picked = pickRandom(list, 3);
      expect(new Set(picked).size).toBe(3);
      expect(picked.every((x) => list.includes(x))).toBe(true);
    }
    expect(list).toEqual(["a", "b", "c", "d", "e"]);
  });

  it("can pick any item, first or last", () => {
    expect(pickRandom(list, 3, () => 0)).toEqual(["a", "b", "c"]);
    expect(pickRandom(list, 3, () => 0.999)).toEqual(["e", "d", "c"]);
  });

  it("gives what there is when the list is short", () => {
    expect(pickRandom(["a"], 3)).toEqual(["a"]);
    expect(pickRandom([], 3)).toEqual([]);
  });
});
