import "server-only";
import { createHash } from "node:crypto";
import {
  alertRecipient,
  databaseDownEmail,
  describeError,
  errorAlertEmail,
  MAX_ALERTS_A_DAY,
  MAX_BROWSER_ALERTS_A_DAY,
  problemKey,
  REPEAT_MS,
  worthAnAlert,
  type ErrorSource,
} from "@/lib/alerts";
import { sendEmail } from "@/server/email";
import { rateLimit } from "@/server/rate-limit";
import { siteUrl } from "@/server/unsubscribe";

// Emails whoever runs the site when something breaks. Called for every server
// error (src/instrumentation.ts), log-in errors (src/lib/auth.ts) and pages
// that crash in the browser (src/app/api/errors). Counts are kept in the
// database, so all server instances share them.

const DB_DOWN_REPEAT_MS = 6 * 60 * 60 * 1000;
let dbDownWindow = 0;

/** Emails an alert, unless it's noise or a repeat. Never throws. */
export async function reportError(error: unknown, source: ErrorSource, now = new Date()): Promise<void> {
  try {
    const to = alertRecipient(process.env);
    const info = describeError(error);
    if (!to || !worthAnAlert(info)) return;

    let allowed: boolean;
    try {
      const key = createHash("sha256").update(problemKey(info, source.where)).digest("hex").slice(0, 32);
      allowed =
        (await rateLimit(`alert:${key}`, 1, REPEAT_MS)) &&
        (source.browser
          ? await rateLimit("alerts:browser", MAX_BROWSER_ALERTS_A_DAY, REPEAT_MS)
          : await rateLimit("alerts:server", MAX_ALERTS_A_DAY - MAX_BROWSER_ALERTS_A_DAY, REPEAT_MS));
    } catch {
      await reportDatabaseDown(to, now);
      return;
    }
    if (allowed) await sendEmail({ to, ...errorAlertEmail(info, source, now) });
  } catch (e) {
    console.error("[alerts] couldn't send an alert:", e instanceof Error ? e.message : e);
  }
}

// With no database to count in, Resend does it: emails with the same key go out once
async function reportDatabaseDown(to: string, now: Date) {
  const window = Math.floor(now.getTime() / DB_DOWN_REPEAT_MS);
  if (window === dbDownWindow) return;
  dbDownWindow = window;
  await sendEmail({ to, ...databaseDownEmail(siteUrl()), idempotencyKey: `database-down-${window}` });
}
