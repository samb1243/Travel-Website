import "server-only";
import sharp, { type OutputInfo } from "sharp";
import { db } from "@/lib/db";

// Photos people upload (trip covers, booking photos). Every file is decoded and
// re-encoded as WebP: that rejects anything that isn't really an image, caps
// the size, and drops camera metadata such as the GPS position a phone adds.
// Stored in the database so it works the same locally and on any host; see
// "Before going live" in the README for moving them to object storage.

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
/** Longest side after resizing: photos are shown wide, avatars small */
const MAX_SIDE = { photo: 1600, avatar: 512 } as const;
export type UploadPurpose = keyof typeof MAX_SIDE;
/** Uploads per person per day, so the database can't be filled up */
export const MAX_UPLOADS_PER_DAY = 60;

export class UploadError extends Error {}

export async function saveUpload(userId: string, file: Blob, purpose: UploadPurpose = "photo"): Promise<{ url: string }> {
  if (file.size === 0) throw new UploadError("That file is empty.");
  if (file.size > MAX_UPLOAD_BYTES) throw new UploadError("Photos can be up to 10 MB.");

  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  if ((await db.upload.count({ where: { userId, createdAt: { gte: since } } })) >= MAX_UPLOADS_PER_DAY) {
    throw new UploadError("That's a lot of photos for one day. Try again tomorrow, or paste a link instead.");
  }

  let out: { data: Buffer; info: OutputInfo };
  try {
    out = await sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 50_000_000, animated: false })
      .rotate() // apply the camera's orientation before the metadata is dropped
      .resize({ width: MAX_SIDE[purpose], height: MAX_SIDE[purpose], fit: "inside", withoutEnlargement: true })
      .webp({ quality: 80 })
      .toBuffer({ resolveWithObject: true });
  } catch {
    throw new UploadError("That doesn't look like a photo. Use a JPEG, PNG, WebP, GIF or HEIC image.");
  }

  const row = await db.upload.create({
    data: { userId, contentType: "image/webp", bytes: new Uint8Array(out.data), width: out.info.width, height: out.info.height },
    select: { id: true },
  });
  return { url: `/img/${row.id}` };
}

/** Whether `url` is a photo this person uploaded (so nobody can borrow another person's upload as theirs). */
export async function isOwnUpload(userId: string, url: string): Promise<boolean> {
  const id = url.startsWith("/img/") ? url.slice(5) : "";
  if (!/^[a-z0-9]{20,40}$/.test(id)) return false;
  return (await db.upload.count({ where: { id, userId } })) > 0;
}

export async function getUpload(id: string) {
  if (!/^[a-z0-9]{20,40}$/.test(id)) return null;
  return db.upload.findUnique({ where: { id }, select: { bytes: true, contentType: true } });
}

/**
 * Photos nothing uses any more are deleted after this long. Uploading happens
 * before the form is saved, so a photo isn't on a trip yet for a moment (or
 * for longer, if someone leaves a form open).
 */
export const UNUSED_UPLOAD_GRACE_MS = 2 * 24 * 60 * 60 * 1000;

/**
 * Daily housekeeping: deletes uploaded photos that no trip cover, booking photo,
 * booking link or profile photo points to any more, e.g. after a trip is
 * deleted or a photo replaced. Copies of a public trip keep using its photos,
 * so a photo goes only once nothing at all points to it. Returns how many went.
 */
export async function cleanUnusedUploads(now = new Date()): Promise<number> {
  const before = new Date(now.getTime() - UNUSED_UPLOAD_GRACE_MS);
  let deleted = 0;
  let cursor: string | undefined;
  for (;;) {
    const batch = await db.upload.findMany({
      where: { createdAt: { lt: before }, ...(cursor ? { id: { gt: cursor } } : {}) },
      select: { id: true },
      orderBy: { id: "asc" },
      take: 500,
    });
    if (batch.length === 0) return deleted;
    cursor = batch[batch.length - 1].id;

    const urls = batch.map((u) => `/img/${u.id}`);
    const [trips, items, links, users] = await Promise.all([
      db.trip.findMany({ where: { coverImageUrl: { in: urls } }, select: { coverImageUrl: true } }),
      db.item.findMany({ where: { imageUrl: { in: urls } }, select: { imageUrl: true } }),
      db.itemLink.findMany({ where: { url: { in: urls } }, select: { url: true } }),
      db.user.findMany({ where: { image: { in: urls } }, select: { image: true } }),
    ]);
    const used = new Set<string | null>([
      ...trips.map((t) => t.coverImageUrl),
      ...items.map((i) => i.imageUrl),
      ...links.map((l) => l.url),
      ...users.map((u) => u.image),
    ]);
    const unused = batch.filter((u) => !used.has(`/img/${u.id}`)).map((u) => u.id);
    if (unused.length) deleted += (await db.upload.deleteMany({ where: { id: { in: unused }, createdAt: { lt: before } } })).count;
  }
}
