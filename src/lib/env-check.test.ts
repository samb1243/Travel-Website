import { describe, expect, it } from "vitest";
import { checkProductionSettings } from "./env-check";

const good = {
  DATABASE_URL: "postgresql://u:p@ep-x-pooler.eu-central-1.aws.neon.tech/neondb?sslmode=require",
  BETTER_AUTH_SECRET: "q9Zt3vYp1sLk8Nf2Wm5Rb7Xc4Hd6Jg0A",
  BETTER_AUTH_URL: "https://wayfold.example.com",
  RESEND_API_KEY: "re_123",
  EMAIL_FROM: "Wayfold <hello@wayfold.example.com>",
  NEXT_PUBLIC_MAPTILER_KEY: "abcdefgh1234",
  NOMINATIM_USER_AGENT: "Wayfold (https://wayfold.example.com)",
  CRON_SECRET: "c7Hq2Lx9Vb4Nm1Pz8Kd3Rf6Tw0Ys5Ja",
  LEGAL_NAME: "Sam Smith",
  LEGAL_EMAIL: "privacy@wayfold.example.com",
};

describe("checkProductionSettings", () => {
  it("passes a complete setup", () => {
    expect(checkProductionSettings(good)).toEqual({ errors: [], warnings: [] });
  });

  it("stops on missing essentials", () => {
    const { errors } = checkProductionSettings({
      ...good,
      DATABASE_URL: "",
      BETTER_AUTH_SECRET: "replace-me-with-a-long-random-string",
      BETTER_AUTH_URL: "http://localhost:3000",
    });
    expect(errors).toHaveLength(3);
  });

  it("rejects a site address with a path or without https", () => {
    expect(checkProductionSettings({ ...good, BETTER_AUTH_URL: "https://wayfold.example.com/" }).errors).toHaveLength(1);
    expect(checkProductionSettings({ ...good, BETTER_AUTH_URL: "wayfold.example.com" }).errors).toHaveLength(1);
  });

  it("warns when the privacy policy has no one to contact", () => {
    expect(checkProductionSettings({ ...good, LEGAL_EMAIL: "" }).warnings).toEqual([expect.stringContaining("LEGAL_NAME / LEGAL_EMAIL")]);
  });

  it("warns when the feedback form's link can't be used", () => {
    expect(checkProductionSettings({ ...good, FEEDBACK_URL: "https://forms.gle/abc123" }).warnings).toEqual([]);
    const editor = { ...good, FEEDBACK_URL: "https://docs.google.com/forms/d/1abc/edit" };
    expect(checkProductionSettings(editor).warnings).toEqual([expect.stringContaining("FEEDBACK_URL")]);
  });

  it("only warns about optional services", () => {
    const { errors, warnings } = checkProductionSettings({ ...good, RESEND_API_KEY: "", NEXT_PUBLIC_MAPTILER_KEY: undefined, GOOGLE_CLIENT_ID: "x", CRON_SECRET: "" });
    expect(errors).toEqual([]);
    expect(warnings).toHaveLength(4);
  });
});
