import { connection } from "next/server";
import { APP_NAME } from "@/lib/brand";
import { buildAccountExport } from "@/server/account-export";
import { rateLimit } from "@/server/rate-limit";
import { getCurrentUser } from "@/server/session";
import { siteUrl } from "@/server/unsubscribe";

/**
 * GET /api/account/export: downloads everything we hold about the signed-in
 * person as one JSON file (Profile → Download or delete). Their own data only.
 */
export async function GET() {
  await connection();
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Log in to download your data" }, { status: 401 });
  if (!(await rateLimit(`export:${user.id}`, 5, 60 * 60_000))) {
    return Response.json({ error: "You've downloaded your data a few times already. Try again in an hour." }, { status: 429 });
  }

  const data = await buildAccountExport(user.id, siteUrl());
  const day = new Date().toISOString().slice(0, 10);
  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="${APP_NAME.toLowerCase()}-data-${day}.json"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
