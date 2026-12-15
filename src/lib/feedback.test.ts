import { describe, expect, it } from "vitest";
import { feedbackFormFrom } from "./feedback";

const form = (FEEDBACK_URL: string) => feedbackFormFrom({ FEEDBACK_URL });

describe("feedbackFormFrom", () => {
  it("is off until FEEDBACK_URL is set", () => {
    expect(feedbackFormFrom({})).toBeNull();
    expect(form("  ")).toBeNull();
  });

  it("takes a Google Form's short or full share address", () => {
    expect(form(" https://forms.gle/AbC123xyz ")).toBe("https://forms.gle/AbC123xyz");
    const full = "https://docs.google.com/forms/d/e/1FAIpQL_abc-123/viewform?usp=sf_link";
    expect(form(full)).toBe(full);
  });

  it("refuses the form's editor address, which nobody else can open", () => {
    expect(form("https://docs.google.com/forms/d/1abc/edit")).toBeNull();
  });

  it("refuses anything that isn't a Google Form", () => {
    expect(form("http://forms.gle/AbC123xyz")).toBeNull();
    expect(form("javascript:alert(1)")).toBeNull();
    expect(form("https://forms.gle.evil.example/AbC123xyz")).toBeNull();
    expect(form("https://docs.google.com/document/d/1abc/viewform")).toBeNull();
    expect(form("https://user:pw@forms.gle/AbC123xyz")).toBeNull();
    expect(form("not a url")).toBeNull();
  });
});
