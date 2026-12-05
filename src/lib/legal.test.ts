import { describe, expect, it } from "vitest";
import { CREDITS, operatorFrom, SUBPROCESSORS } from "./legal";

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
