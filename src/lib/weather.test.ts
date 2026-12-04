import { describe, expect, it } from "vitest";
import {
  describeWeather,
  forecastHorizon,
  rainyShareText,
  roundCoord,
  splitStay,
  stayDates,
  summariseForecast,
  summariseTypical,
  typicalRanges,
} from "./weather";

describe("which days need which weather", () => {
  it("lists the days at a stop, at most two weeks", () => {
    expect(stayDates("2027-05-14", "2027-05-17")).toEqual(["2027-05-14", "2027-05-15", "2027-05-16", "2027-05-17"]);
    expect(stayDates("2027-05-14", null)).toEqual(["2027-05-14"]);
    expect(stayDates("2027-05-14", "2027-05-10")).toEqual(["2027-05-14"]);
    expect(stayDates("2027-05-01", "2027-06-30")).toHaveLength(14);
  });

  it("uses the forecast for the next 16 days and typical weather after that; past days need neither", () => {
    expect(forecastHorizon("2026-12-04")).toBe("2026-12-19");
    const days = stayDates("2026-12-02", "2026-12-22");
    const { forecast, typical } = splitStay(days, "2026-12-04");
    expect(forecast[0]).toBe("2026-12-04");
    expect(forecast.at(-1)).toBe("2026-12-15"); // the stay is cut at 14 days
    expect(typical).toEqual([]);
    expect(splitStay(stayDates("2027-05-14", "2027-05-17"), "2026-12-04")).toEqual({ forecast: [], typical: stayDates("2027-05-14", "2027-05-17") });
  });

  it("looks up the same dates in the last three years with complete data", () => {
    expect(typicalRanges(["2027-05-14", "2027-05-17"], "2026-12-04")).toEqual([
      ["2026-05-14", "2026-05-17"],
      ["2025-05-14", "2025-05-17"],
      ["2024-05-14", "2024-05-17"],
    ]);
    // Last year's dates only just passed: skipped until the archive has them
    expect(typicalRanges(["2027-12-01", "2027-12-03"], "2026-12-04")[0]).toEqual(["2025-12-01", "2025-12-03"]);
  });

  it("rounds locations to about 10 km", () => {
    expect(roundCoord(52.3731)).toBe(52.4);
    expect(roundCoord(-9.1393)).toBe(-9.1);
  });
});

describe("summaries", () => {
  it("names weather codes, with something sensible for unknown ones", () => {
    expect(describeWeather(0)).toEqual({ label: "Clear", emoji: "☀️" });
    expect(describeWeather(63).label).toBe("Rain");
    expect(describeWeather(-1).label).toBe("Mixed");
  });

  it("averages past years and counts rainy days", () => {
    const year = (rain: number[]) => rain.map((r, i) => ({ code: r ? 61 : 1, max: 20 + i, min: 10, rain: r }));
    const t = summariseTypical([year([0, 0, 5, 0]), year([2, 0, 0, 0]), []]);
    expect(t).toMatchObject({ max: 22, min: 10, rainyShare: 0.25, years: 2, code: 1 });
    expect(summariseTypical([[], []])).toBeNull();
  });

  it("sums up a forecast by the most notable sky", () => {
    const s = summariseForecast([
      { date: "a", code: 0, max: 21, min: 12, rainChance: 10 },
      { date: "b", code: 61, max: 18, min: 9, rainChance: 80 },
      { date: "c", code: 3, max: 19, min: 11, rainChance: 40 },
    ]);
    expect(s).toEqual({ code: 61, max: 21, min: 9, rainyDays: 1 });
    expect(summariseForecast([])).toBeNull();
  });

  it("says how often it rains in words", () => {
    expect(rainyShareText(0.05)).toBe("rarely rains");
    expect(rainyShareText(0.3)).toBe("rain on about 3 in 10 days");
    expect(rainyShareText(0.7)).toBe("rain most days");
  });
});
