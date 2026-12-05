import { describe, expect, it } from "vitest";
import { supportLinkFrom } from "./support";

describe("supportLinkFrom", () => {
  it("is hidden until SUPPORT_URL is set", () => {
    expect(supportLinkFrom({})).toBeNull();
    expect(supportLinkFrom({ SUPPORT_URL: "  " })).toBeNull();
  });

  it("names the site the tip goes through", () => {
    expect(supportLinkFrom({ SUPPORT_URL: "https://ko-fi.com/tripster" })).toEqual({ href: "https://ko-fi.com/tripster", via: "Ko-fi" });
    expect(supportLinkFrom({ SUPPORT_URL: "https://www.buymeacoffee.com/tripster" })?.via).toBe("Buy Me a Coffee");
    expect(supportLinkFrom({ SUPPORT_URL: "https://buy.stripe.com/test_abc123" })?.via).toBe("Stripe");
    expect(supportLinkFrom({ SUPPORT_URL: "https://tips.example.org/t" })?.via).toBe("tips.example.org");
    expect(supportLinkFrom({ SUPPORT_URL: "https://tips.example.org/t", SUPPORT_NAME: "Our tip jar" })?.via).toBe("Our tip jar");
  });

  it("only takes plain https addresses", () => {
    expect(supportLinkFrom({ SUPPORT_URL: "http://ko-fi.com/tripster" })).toBeNull();
    expect(supportLinkFrom({ SUPPORT_URL: "javascript:alert(1)" })).toBeNull();
    expect(supportLinkFrom({ SUPPORT_URL: "https://user:pw@ko-fi.com/x" })).toBeNull();
    expect(supportLinkFrom({ SUPPORT_URL: "not a url" })).toBeNull();
  });

  it("doesn't mistake look-alike hosts for known sites", () => {
    expect(supportLinkFrom({ SUPPORT_URL: "https://ko-fi.com.evil.example/x" })?.via).toBe("ko-fi.com.evil.example");
  });
});
