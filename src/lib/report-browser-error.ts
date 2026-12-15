import { describeError, worthAnAlert } from "@/lib/alerts";

let reported = false;

/**
 * Tells the server a page crashed in this browser (POST /api/errors), so
 * whoever runs the site hears about it. Server errors arrive with a digest and
 * have been reported already. Once per page load.
 */
export function reportBrowserError(error: unknown) {
  const e = describeError(error);
  if (reported || e.digest || process.env.NODE_ENV !== "production" || !worthAnAlert(e)) return;
  reported = true;
  fetch("/api/errors", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: e.name.slice(0, 100), message: e.message.slice(0, 1000), stack: e.stack?.slice(0, 3000) ?? null, path: location.pathname.slice(0, 300) }),
    keepalive: true,
  }).catch(() => {});
}
