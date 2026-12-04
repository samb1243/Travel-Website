// Weather: the right stops get a forecast or typical weather, only rounded
// coordinates are sent, answers are cached, and a broken weather service
// never breaks a page. Open-Meteo is faked here; nothing leaves the machine.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getTripWeather, type WeatherStop } from "@/server/weather";
import { db } from "./helpers";

const TODAY = "2026-12-04";
let calls: URL[] = [];
let failing = false;

function fakeOpenMeteo(input: string | URL | Request) {
  const url = new URL(input instanceof Request ? input.url : input);
  calls.push(url);
  if (failing) return Promise.resolve(new Response("down", { status: 503 }));
  if (url.hostname.startsWith("archive")) {
    const start = url.searchParams.get("start_date")!;
    const time = [start, start.replace(/\d\d$/, (d) => String(Number(d) + 1).padStart(2, "0"))];
    return Promise.resolve(
      Response.json({ daily: { time, weather_code: [1, 61], temperature_2m_max: [20, 22], temperature_2m_min: [10, 12], precipitation_sum: [0, 4] } }),
    );
  }
  const time = Array.from({ length: 16 }, (_, i) => `2026-12-${String(4 + i).padStart(2, "0")}`);
  return Promise.resolve(
    Response.json({
      daily: {
        time,
        weather_code: time.map(() => 3),
        temperature_2m_max: time.map(() => 8),
        temperature_2m_min: time.map(() => 4),
        precipitation_probability_max: time.map(() => 30),
      },
    }),
  );
}

const stop = (over: Partial<WeatherStop>): WeatherStop => ({ id: "s", lat: 52.3731, lng: 4.8922, arriveOn: "2026-12-05", departOn: "2026-12-07", ...over });

beforeEach(async () => {
  calls = [];
  failing = false;
  vi.stubGlobal("fetch", vi.fn(fakeOpenMeteo));
  await db.weatherCache.deleteMany();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("getTripWeather", () => {
  it("forecasts stops in the next 16 days and gives typical weather further out; skips past or unplaced stops", async () => {
    const w = await getTripWeather(
      [
        stop({ id: "soon" }),
        stop({ id: "may", lat: 48.2082, lng: 16.3738, arriveOn: "2027-05-14", departOn: "2027-05-15" }),
        stop({ id: "past", arriveOn: "2026-11-01", departOn: "2026-11-03" }),
        stop({ id: "nowhere", lat: null, lng: null }),
        stop({ id: "undated", arriveOn: null, departOn: null }),
      ],
      TODAY,
    );
    expect(Object.keys(w).sort()).toEqual(["may", "soon"]);
    expect(w.soon.forecast.map((d) => d.date)).toEqual(["2026-12-05", "2026-12-06", "2026-12-07"]);
    expect(w.soon.typical).toBeNull();
    expect(w.may.forecast).toEqual([]);
    expect(w.may.typical).toMatchObject({ max: 21, min: 11, rainyShare: 0.5, years: 3 });
  });

  it("sends only rounded coordinates and dates, and caches the answers", async () => {
    await getTripWeather([stop({ id: "a" })], TODAY);
    expect(calls).toHaveLength(1);
    expect(calls[0].searchParams.get("latitude")).toBe("52.4");
    expect(calls[0].searchParams.get("longitude")).toBe("4.9");

    // Same place (rounded), another stop: from the cache
    await getTripWeather([stop({ id: "b", lat: 52.41, lng: 4.88 })], TODAY);
    expect(calls).toHaveLength(1);
    expect(await db.weatherCache.count()).toBe(1);
  });

  it("never throws: a broken service just means no weather, and a stale copy is better than none", async () => {
    failing = true;
    await expect(getTripWeather([stop({ id: "a" })], TODAY)).resolves.toEqual({});

    failing = false;
    await getTripWeather([stop({ id: "a" })], TODAY);
    await db.weatherCache.updateMany({ data: { fetchedAt: new Date("2020-01-01") } }); // expired
    failing = true;
    const stale = await getTripWeather([stop({ id: "a" })], TODAY);
    expect(stale.a.forecast).toHaveLength(3);
  });

  it("can be switched off", async () => {
    vi.stubEnv("WEATHER", "off");
    expect(await getTripWeather([stop({ id: "a" })], TODAY)).toEqual({});
    expect(calls).toHaveLength(0);
  });
});
