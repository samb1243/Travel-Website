"use server";

import { revalidatePath } from "next/cache";
import { notFound } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { snippet } from "@/lib/activity";
import { logActivity } from "@/server/activity";
import { requireItemEditor } from "@/server/permissions";
import { rateLimit } from "@/server/rate-limit";
import { requireUser } from "@/server/session";

// Comments on bookings, for the trip's planners. Anyone planning the trip can
// read and add them; you can remove your own, and the owner can remove any.

const MAX_COMMENTS_PER_ITEM = 200;

const id = z.string().min(1).max(40);
const commentBody = z
  .string()
  .transform((v) => v.replace(/[\u0000-\u0008\u000b-\u001f\u007f]+/g, "").trim())
  .pipe(z.string().min(1, "Write something first").max(1000, "Keep it under 1,000 characters"));

export type CommentRow = { id: string; authorId: string | null; authorName: string | null; body: string; createdAt: string; canDelete: boolean };

export async function loadComments(itemId: string): Promise<CommentRow[]> {
  const { user, tripId } = await requireItemEditor(id.parse(itemId));
  const [rows, trip] = await Promise.all([
    db.itemComment.findMany({
      where: { itemId },
      orderBy: { createdAt: "asc" },
      take: MAX_COMMENTS_PER_ITEM,
      select: { id: true, authorId: true, author: { select: { name: true } }, body: true, createdAt: true },
    }),
    db.trip.findUniqueOrThrow({ where: { id: tripId }, select: { ownerId: true } }),
  ]);
  return rows.map(({ author, createdAt, ...c }) => ({
    ...c,
    authorName: author?.name ?? null,
    createdAt: createdAt.toISOString(),
    canDelete: c.authorId === user.id || trip.ownerId === user.id,
  }));
}

export async function addComment(itemId: string, body: string): Promise<{ ok: true } | { ok: false; message: string }> {
  const { user, tripId } = await requireItemEditor(id.parse(itemId));
  const parsed = commentBody.safeParse(body);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Check your comment." };
  if (!(await rateLimit(`comment:${user.id}`, 30, 60_000))) return { ok: false, message: "That's a lot of comments. Wait a minute." };
  if ((await db.itemComment.count({ where: { itemId } })) >= MAX_COMMENTS_PER_ITEM) {
    return { ok: false, message: `A booking can have up to ${MAX_COMMENTS_PER_ITEM} comments.` };
  }
  const item = await db.item.findUniqueOrThrow({ where: { id: itemId }, select: { title: true } });
  await db.itemComment.create({ data: { itemId, tripId, authorId: user.id, body: parsed.data } });
  await logActivity({ tripId, actorId: user.id, kind: "COMMENTED", subjectId: itemId, subject: item.title, detail: { text: snippet(parsed.data) } });
  revalidatePath(`/trips/${tripId}`, "layout");
  return { ok: true };
}

export async function deleteComment(commentId: string): Promise<{ ok: true } | { ok: false; message: string }> {
  const user = await requireUser(); // signed out: to the login page first, like every action
  const comment = await db.itemComment.findUnique({
    where: { id: id.parse(commentId) },
    select: { itemId: true, authorId: true, trip: { select: { ownerId: true } } },
  });
  if (!comment) notFound();
  // Must still be planning the trip; same answer as "not found" if not
  const { tripId } = await requireItemEditor(comment.itemId);
  if (comment.authorId !== user.id && comment.trip.ownerId !== user.id) {
    return { ok: false, message: "You can only remove your own comments." };
  }
  await db.itemComment.delete({ where: { id: commentId } });
  revalidatePath(`/trips/${tripId}`, "layout");
  return { ok: true };
}
