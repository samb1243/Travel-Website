import type { Instrumentation } from "next";
import { checkProductionSettings, isLiveSite } from "@/lib/env-check";

/**
 * Runs once when a server instance starts. In production, refuses to start
 * without the essential settings (so a misconfigured deploy fails loudly
 * instead of half-working) and warns about missing optional services.
 */
export function register() {
  if (!isLiveSite(process.env)) return;
  const { errors, warnings } = checkProductionSettings(process.env);
  for (const w of warnings) console.warn(`[settings] ${w}`);
  if (errors.length) {
    throw new Error(`Wayfold can't start; fix these settings:\n- ${errors.join("\n- ")}`);
  }
}

const DOING = { render: "showing a page", route: "answering a request", action: "saving a change", proxy: "checking a log-in" } as const;

/**
 * Runs for every error the server didn't handle (pages, actions, the API, the
 * daily job): emails whoever runs the site. Next.js logs the error itself.
 */
export const onRequestError: Instrumentation.onRequestError = async (error, _request, context) => {
  if (process.env.NEXT_RUNTIME !== "nodejs" || !isLiveSite(process.env)) return;
  const { reportError } = await import("@/server/alerts");
  // routePath is the file's path ("/trips/[id]"), so it never holds a real id or private link
  await reportError(error, { where: context.routePath, doing: DOING[context.routeType] ?? "handling a request" });
};
