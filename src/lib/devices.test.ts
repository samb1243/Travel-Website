import { describe, expect, it } from "vitest";
import { describeDevice, lastActiveLabel } from "./devices";

describe("describeDevice", () => {
  it("names common phones and computers", () => {
    const cases: [string, string, string][] = [
      ["Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1", "Safari on iPhone", "phone"],
      ["Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0 Mobile/15E148 Safari/604.1", "Chrome on iPhone", "phone"],
      ["Mozilla/5.0 (Linux; Android 15; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36", "Chrome on Android", "phone"],
      ["Mozilla/5.0 (Linux; Android 14; SM-X710) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/26.0 Chrome/122.0 Safari/537.36", "Samsung Internet on Android", "tablet"],
      ["Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36 Edg/131.0", "Edge on Windows", "computer"],
      ["Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15", "Safari on Mac", "computer"],
      ["Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0", "Firefox on Linux", "computer"],
      ["Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1", "Safari on iPad", "tablet"],
    ];
    for (const [ua, label, kind] of cases) expect(describeDevice(ua)).toEqual({ label, kind });
  });

  it("says so when it can't tell", () => {
    expect(describeDevice(null)).toEqual({ kind: "unknown", label: "Unknown device" });
    expect(describeDevice("curl/8.0")).toEqual({ kind: "unknown", label: "Unknown device" });
  });
});

describe("lastActiveLabel", () => {
  const now = new Date("2026-12-05T15:00:00Z");
  it("is about days, since sessions update about once a day", () => {
    expect(lastActiveLabel(new Date("2026-12-05T01:00:00Z"), now)).toBe("Active today");
    expect(lastActiveLabel(new Date("2026-12-04T23:00:00Z"), now)).toBe("Active yesterday");
    expect(lastActiveLabel(new Date("2026-12-01T10:00:00Z"), now)).toBe("Last active 4 days ago");
    expect(lastActiveLabel(new Date("2026-11-04T10:00:00Z"), now)).toBe("Last active 4 Nov 2026");
  });
});
