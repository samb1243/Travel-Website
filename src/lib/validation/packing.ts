import { z } from "zod";
import { MAX_PACKING_QUANTITY, MAX_SAVED_PACKING_ITEMS, PACKING_CATEGORIES } from "@/lib/packing";

const id = z.string().min(1).max(40);

export const packingName = z
  .string()
  .trim()
  .min(1, "Say what it is")
  .max(80, "Keep it under 80 characters")
  // No line breaks or control characters in a one-line name
  .transform((v) => v.replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " "));

const quantity = z.coerce
  .number()
  .int("Use a whole number")
  .min(1, "At least 1")
  .max(MAX_PACKING_QUANTITY, `Up to ${MAX_PACKING_QUANTITY}`);

export const packingAddSchema = z.object({
  name: packingName,
  /** Left out: guessed from the name */
  category: z.enum(PACKING_CATEGORIES).optional(),
  quantity: quantity.default(1),
  /** true: on the group's shared list instead of your own */
  shared: z.boolean().default(false),
});

export const packingUpdateSchema = z.object({
  name: packingName,
  category: z.enum(PACKING_CATEGORIES),
  quantity,
  /** Shared things only: who's bringing it */
  bringerId: id.nullable().default(null),
});

/** "Save as my list", stored on the user and checked again when read back */
export const savedPackingListSchema = z
  .array(z.object({ name: packingName, category: z.enum(PACKING_CATEGORIES), quantity }))
  .max(MAX_SAVED_PACKING_ITEMS);

export function readSavedPackingList(value: unknown) {
  const parsed = savedPackingListSchema.safeParse(value);
  return parsed.success ? parsed.data : [];
}

export type PackingAddInput = z.input<typeof packingAddSchema>;
export type PackingUpdateInput = z.input<typeof packingUpdateSchema>;
