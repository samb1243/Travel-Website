import { connection, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { EMAIL_SETTING, parseEmailKind, verifyUnsubscribe } from "@/server/unsubscribe";

/**
 * POST /api/unsubscribe?u=…&t=…(&k=activity) : one-click unsubscribe (RFC
 * 8058), used by mail apps' own "unsubscribe" buttons. The link is signed for
 * one account and one kind of email.
 */
export async function POST(request: NextRequest) {
  await connection();
  const u = request.nextUrl.searchParams.get("u");
  const t = request.nextUrl.searchParams.get("t");
  const kind = parseEmailKind(request.nextUrl.searchParams.get("k"));
  if (!verifyUnsubscribe(u, t, kind)) return new Response("Invalid link", { status: 400 });
  await db.user.updateMany({ where: { id: u }, data: { [EMAIL_SETTING[kind]]: false } });
  return new Response(kind === "activity" ? "Group update emails are off." : "Reminder emails are off.", { status: 200 });
}
