import { connection, type NextRequest } from "next/server";
import { z } from "zod";
import { pageKind } from "@/lib/alerts";
import { describeDevice } from "@/lib/devices";
import { isLiveSite } from "@/lib/env-check";
import { reportError } from "@/server/alerts";
import { rateLimit } from "@/server/rate-limit";

const reportSchema = z.object({
  name: z.string().max(100),
  message: z.string().max(1000),
  stack: z.string().max(3000).nullable(),
  path: z.string().max(300),
});

const MAX_BYTES = 20_000;

/**
 * POST /api/errors: a page crashed in someone's browser (sent by the error
 * pages). Open to everyone, since visitors needn't be logged in, so it's kept
 * small: only from the site's own pages, a daily limit, and nothing is stored.
 */
export async function POST(request: NextRequest) {
  await connection();
  const done = new Response(null, { status: 204 });
  if (!isLiveSite(process.env)) return done;

  const origin = request.headers.get("origin");
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== request.headers.get("host")) return new Response("Forbidden", { status: 403 });
  if (Number(request.headers.get("content-length") ?? Infinity) > MAX_BYTES) return new Response("Too large", { status: 413 });

  const parsed = reportSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return new Response("Invalid report", { status: 400 });
  if (!(await rateLimit("browser-errors", 200, 24 * 60 * 60_000))) return new Response("Too many requests", { status: 429 });

  const { path, ...error } = parsed.data;
  await reportError(error, {
    where: pageKind(path),
    doing: "in the visitor's browser",
    browser: describeDevice(request.headers.get("user-agent")).label,
  });
  return done;
}
