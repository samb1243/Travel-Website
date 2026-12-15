import { describe, expect, it } from "vitest";
import { CREDITS, databaseRegionFrom, operatorFrom, optionalServicesFrom, SUBPROCESSORS, subprocessorsFor } from "./legal";

describe("operatorFrom", () => {
  it("reads who runs the site from the environment", () => {
    expect(operatorFrom({ LEGAL_NAME: " Sam Smith ", LEGAL_EMAIL: "privacy@example.com", LEGAL_ADDRESS: "1 High St", LEGAL_LAW: "Scotland" })).toEqual({
      name: "Sam Smith",
      email: "privacy@example.com",
      address: "1 High St",
      law: "Scotland",
    });
  });

  it("leaves unset details empty, so the pages show a placeholder, and defaults the law", () => {
    expect(operatorFrom({ LEGAL_NAME: "", LEGAL_EMAIL: "not-an-email" })).toEqual({ name: null, email: null, address: null, law: "England and Wales" });
  });
});

describe("lists", () => {
  it("names every outside service with a link to its policy", () => {
    for (const s of [...SUBPROCESSORS, ...CREDITS]) expect(s.href).toMatch(/^https:\/\//);
    expect(SUBPROCESSORS.map((s) => s.name)).toEqual(expect.arrayContaining(["Vercel", "Neon", "Resend", "Anthropic"]));
  });
});

describe("the services list matches the site's setup", () => {
  const names = (env: Record<string, string>) => subprocessorsFor(env).map((s) => s.name);
  const neon = (env: Record<string, string>) => subprocessorsFor(env).find((s) => s.name === "Neon")!.where;

  it("leaves out Google sign-in, Claude, tips and the feedback form until they're set up", () => {
    expect(optionalServicesFrom({})).toEqual({ google: false, claude: false, tips: false, feedback: false });
    expect(names({})).not.toEqual(expect.arrayContaining(["Google"]));
    expect(names({})).not.toContain("Google Forms");
    expect(names({})).not.toContain("Anthropic");
    expect(names({})).toEqual(expect.arrayContaining(["Vercel", "Neon", "Resend", "MapTiler", "Open-Meteo"]));
  });

  it("lists each optional service once it's set up", () => {
    const env = { GOOGLE_CLIENT_ID: "id", GOOGLE_CLIENT_SECRET: "secret", ANTHROPIC_API_KEY: "key", SUPPORT_URL: "https://ko-fi.com/wayfold", FEEDBACK_URL: "https://forms.gle/abc123" };
    expect(optionalServicesFrom(env)).toEqual({ google: true, claude: true, tips: true, feedback: true });
    expect(names(env)).toEqual(SUBPROCESSORS.map((s) => s.name));
  });

  it("needs both Google settings, and a usable tip link", () => {
    expect(optionalServicesFrom({ GOOGLE_CLIENT_ID: "id", SUPPORT_URL: "http://ko-fi.com/x" })).toMatchObject({ google: false, tips: false });
    expect(optionalServicesFrom({ ANTHROPIC_API_KEY: "  " }).claude).toBe(false);
  });

  it("names the database's real region from its address", () => {
    const url = (host: string) => ({ DATABASE_URL: `postgresql://u:p@${host}/neondb?sslmode=require` });
    expect(databaseRegionFrom(url("ep-cool-dew-123-pooler.c-2.eu-west-2.aws.neon.tech"))).toBe("UK (London)");
    expect(databaseRegionFrom(url("ep-cool-dew-123.eu-central-1.aws.neon.tech"))).toBe("Germany (Frankfurt)");
    expect(databaseRegionFrom(url("ep-cool-dew-123.eastus2.azure.neon.tech"))).toBe("USA");
    expect(neon(url("ep-cool-dew-123-pooler.eu-west-2.aws.neon.tech"))).toBe("UK (London)");
  });

  it("falls back to the general wording when the region isn't known", () => {
    expect(databaseRegionFrom({ DATABASE_URL: "postgresql://u:p@localhost:5432/db" })).toBeNull();
    expect(databaseRegionFrom({ DATABASE_URL: "postgresql://u:p@ep-x.mars-north-9.aws.neon.tech/db" })).toBeNull();
    expect(databaseRegionFrom({ DATABASE_URL: "not a url" })).toBeNull();
    expect(neon({})).toBe("Region chosen at setup");
  });
});

describe("sign-up needs the terms ticked", () => {
  const base = { name: "Robin", email: "robin@example.com", password: "a-long-password" };

  it("refuses without the tick box", async () => {
    const { signUpSchema, TERMS_REQUIRED } = await import("./validation/auth");
    const r = signUpSchema.safeParse(base);
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]).toMatchObject({ path: ["acceptTerms"], message: TERMS_REQUIRED });
    expect(signUpSchema.safeParse({ ...base, acceptTerms: "yes" }).success).toBe(false);
  });

  it("sends acceptTerms: true when ticked", async () => {
    const { signUpSchema } = await import("./validation/auth");
    expect(signUpSchema.parse({ ...base, acceptTerms: "on" }).acceptTerms).toBe(true);
  });
});
