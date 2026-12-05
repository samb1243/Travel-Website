import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

// Signed "stop these emails" links: anyone with the link from their own email
// can switch that kind of email off with one click, without logging in, and
// nobody can make a link for someone else's account. Each kind has its own
// signature, so a reminders link can't switch off group updates, and back.

export type EmailKind = "reminders" | "activity";
export const EMAIL_KINDS: readonly EmailKind[] = ["reminders", "activity"];

/** The account setting each kind of email follows */
export const EMAIL_SETTING = { reminders: "emailReminders", activity: "activityEmails" } as const satisfies Record<EmailKind, string>;

const secret = () => {
  const s = process.env.BETTER_AUTH_SECRET;
  if (!s) throw new Error("BETTER_AUTH_SECRET is not set");
  return `${s}:unsubscribe`;
};

// Reminder links sign just the user id (links already sent keep working)
const signed = (userId: string, kind: EmailKind) => (kind === "reminders" ? userId : `${kind}:${userId}`);

export const unsubscribeToken = (userId: string, kind: EmailKind = "reminders") =>
  createHmac("sha256", secret()).update(signed(userId, kind)).digest("base64url");

export const parseEmailKind = (k: unknown): EmailKind => (k === "activity" ? "activity" : "reminders");

export function verifyUnsubscribe(userId: unknown, token: unknown, kind: EmailKind = "reminders"): userId is string {
  if (typeof userId !== "string" || typeof token !== "string" || userId.length > 40 || token.length > 100) return false;
  const expected = Buffer.from(unsubscribeToken(userId, kind));
  const given = Buffer.from(token);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

export const siteUrl = () => (process.env.BETTER_AUTH_URL ?? "http://localhost:3000").replace(/\/$/, "");

export function unsubscribeUrls(userId: string, kind: EmailKind = "reminders") {
  const q = `u=${encodeURIComponent(userId)}&t=${unsubscribeToken(userId, kind)}${kind === "reminders" ? "" : `&k=${kind}`}`;
  return { page: `${siteUrl()}/unsubscribe?${q}`, oneClick: `${siteUrl()}/api/unsubscribe?${q}` };
}

/** Headers so mail apps show their own "Unsubscribe" button */
export function unsubscribeHeaders(userId: string, kind: EmailKind) {
  return { "List-Unsubscribe": `<${unsubscribeUrls(userId, kind).oneClick}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" };
}
