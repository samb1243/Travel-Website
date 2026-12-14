import { describe, expect, it } from "vitest";
import { withVerifiedSsl } from "./db-url";

const NEON = "postgresql://neondb_owner:p%40ss@ep-x-pooler.eu-west-2.aws.neon.tech/neondb";

describe("withVerifiedSsl", () => {
  it("asks for full certificate checks instead of require, prefer or verify-ca", () => {
    for (const mode of ["require", "prefer", "verify-ca", "REQUIRE"]) {
      expect(withVerifiedSsl(`${NEON}?sslmode=${mode}`)).toBe(`${NEON}?sslmode=verify-full`);
    }
  });

  it("keeps the other settings and the password exactly as they were", () => {
    expect(withVerifiedSsl(`${NEON}?sslmode=require&channel_binding=require`)).toBe(
      `${NEON}?sslmode=verify-full&channel_binding=require`,
    );
    expect(withVerifiedSsl(`${NEON}?channel_binding=require&sslmode=require`)).toBe(
      `${NEON}?channel_binding=require&sslmode=verify-full`,
    );
  });

  it("leaves strings without a weaker mode alone", () => {
    const local = "postgresql://tripstack:tripstack@localhost:5432/tripstack?schema=public";
    expect(withVerifiedSsl(local)).toBe(local);
    expect(withVerifiedSsl(`${NEON}?sslmode=verify-full`)).toBe(`${NEON}?sslmode=verify-full`);
    expect(withVerifiedSsl(`${NEON}?sslmode=disable`)).toBe(`${NEON}?sslmode=disable`);
  });

  it("respects an explicit choice of libpq's meanings", () => {
    const s = `${NEON}?uselibpqcompat=true&sslmode=require`;
    expect(withVerifiedSsl(s)).toBe(s);
  });
});
