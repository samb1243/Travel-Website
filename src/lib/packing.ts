// Packing lists: categories, the suggested list for a trip, guessing a
// category from a name, and progress. Pure functions (unit-tested); saving is
// in src/server/actions/packing.ts.

import type { PackingCategory, TripType } from "@/generated/prisma/enums";

export const PACKING_CATEGORIES = [
  "DOCUMENTS",
  "CLOTHES",
  "TOILETRIES",
  "HEALTH",
  "ELECTRONICS",
  "GEAR",
  "OTHER",
] as const satisfies readonly PackingCategory[];

export const PACKING_CATEGORY_LABEL: Record<PackingCategory, string> = {
  DOCUMENTS: "Documents & money",
  CLOTHES: "Clothes & shoes",
  TOILETRIES: "Toiletries",
  HEALTH: "Health",
  ELECTRONICS: "Electronics",
  GEAR: "Gear & bags",
  OTHER: "Other",
};

/** Per person per trip, and for the group's shared list */
export const MAX_PACKING_ITEMS = 300;
/** "Save as my list" */
export const MAX_SAVED_PACKING_ITEMS = 200;
export const MAX_PACKING_QUANTITY = 99;

export type PackingLine = { name: string; category: PackingCategory; quantity: number };

// Things almost every trip needs, then extras for each kind of trip.
const BASE: PackingLine[] = [
  { name: "Passport or ID card", category: "DOCUMENTS", quantity: 1 },
  { name: "Bank cards", category: "DOCUMENTS", quantity: 1 },
  { name: "Some cash in the local currency", category: "DOCUMENTS", quantity: 1 },
  { name: "Travel insurance details", category: "DOCUMENTS", quantity: 1 },
  { name: "Phone and charger", category: "ELECTRONICS", quantity: 1 },
  { name: "Travel adapter", category: "ELECTRONICS", quantity: 1 },
  { name: "Power bank", category: "ELECTRONICS", quantity: 1 },
  { name: "Headphones", category: "ELECTRONICS", quantity: 1 },
  { name: "Toothbrush and toothpaste", category: "TOILETRIES", quantity: 1 },
  { name: "Deodorant", category: "TOILETRIES", quantity: 1 },
  { name: "Shampoo and shower gel", category: "TOILETRIES", quantity: 1 },
  { name: "Prescription medicines", category: "HEALTH", quantity: 1 },
  { name: "Painkillers", category: "HEALTH", quantity: 1 },
  { name: "Plasters", category: "HEALTH", quantity: 1 },
  { name: "Trousers or shorts", category: "CLOTHES", quantity: 2 },
  { name: "Jumper or fleece", category: "CLOTHES", quantity: 1 },
  { name: "Sleepwear", category: "CLOTHES", quantity: 1 },
  { name: "Comfortable walking shoes", category: "CLOTHES", quantity: 1 },
  { name: "Reusable water bottle", category: "GEAR", quantity: 1 },
  { name: "Day bag", category: "GEAR", quantity: 1 },
];

const BY_TYPE: Partial<Record<TripType, PackingLine[]>> = {
  BACKPACKING: [
    { name: "Padlock", category: "GEAR", quantity: 1 },
    { name: "Microfibre towel", category: "GEAR", quantity: 1 },
    { name: "Packing cubes", category: "GEAR", quantity: 1 },
    { name: "Earplugs and eye mask", category: "HEALTH", quantity: 1 },
    { name: "Laundry bag", category: "GEAR", quantity: 1 },
  ],
  MULTI_CITY: [
    { name: "Packing cubes", category: "GEAR", quantity: 1 },
    { name: "Compact umbrella", category: "GEAR", quantity: 1 },
  ],
  CITY_BREAK: [
    { name: "Outfit for an evening out", category: "CLOTHES", quantity: 1 },
    { name: "Compact umbrella", category: "GEAR", quantity: 1 },
  ],
  ROAD_TRIP: [
    { name: "Driving licence", category: "DOCUMENTS", quantity: 1 },
    { name: "Phone mount and car charger", category: "ELECTRONICS", quantity: 1 },
    { name: "Sunglasses", category: "CLOTHES", quantity: 1 },
    { name: "Snacks for the road", category: "OTHER", quantity: 1 },
  ],
  RAIL: [
    { name: "Rail pass or tickets", category: "DOCUMENTS", quantity: 1 },
    { name: "Snacks for the journey", category: "OTHER", quantity: 1 },
    { name: "Book or downloaded films", category: "OTHER", quantity: 1 },
    { name: "Earplugs and eye mask", category: "HEALTH", quantity: 1 },
  ],
  HIKING: [
    { name: "Hiking boots", category: "CLOTHES", quantity: 1 },
    { name: "Hiking socks", category: "CLOTHES", quantity: 3 },
    { name: "Waterproof jacket", category: "CLOTHES", quantity: 1 },
    { name: "Sun hat", category: "CLOTHES", quantity: 1 },
    { name: "Walking poles", category: "GEAR", quantity: 1 },
    { name: "Head torch", category: "ELECTRONICS", quantity: 1 },
    { name: "Offline map of the route", category: "ELECTRONICS", quantity: 1 },
    { name: "Blister plasters", category: "HEALTH", quantity: 1 },
    { name: "Sun cream", category: "TOILETRIES", quantity: 1 },
  ],
  CYCLING: [
    { name: "Helmet", category: "GEAR", quantity: 1 },
    { name: "Padded cycling shorts", category: "CLOTHES", quantity: 2 },
    { name: "Waterproof jacket", category: "CLOTHES", quantity: 1 },
    { name: "Puncture repair kit and pump", category: "GEAR", quantity: 1 },
    { name: "Bike lights", category: "ELECTRONICS", quantity: 1 },
    { name: "Bike lock", category: "GEAR", quantity: 1 },
    { name: "Sun cream", category: "TOILETRIES", quantity: 1 },
  ],
  BEACH: [
    { name: "Swimwear", category: "CLOTHES", quantity: 2 },
    { name: "Flip-flops", category: "CLOTHES", quantity: 1 },
    { name: "Sun hat", category: "CLOTHES", quantity: 1 },
    { name: "Sunglasses", category: "CLOTHES", quantity: 1 },
    { name: "Sun cream", category: "TOILETRIES", quantity: 1 },
    { name: "After-sun", category: "TOILETRIES", quantity: 1 },
    { name: "Beach towel", category: "GEAR", quantity: 1 },
  ],
  SNOW: [
    { name: "Thermal base layers", category: "CLOTHES", quantity: 2 },
    { name: "Ski jacket and trousers", category: "CLOTHES", quantity: 1 },
    { name: "Gloves", category: "CLOTHES", quantity: 1 },
    { name: "Warm hat", category: "CLOTHES", quantity: 1 },
    { name: "Neck warmer", category: "CLOTHES", quantity: 1 },
    { name: "Goggles", category: "GEAR", quantity: 1 },
    { name: "Sun cream", category: "TOILETRIES", quantity: 1 },
    { name: "Lip balm with SPF", category: "TOILETRIES", quantity: 1 },
  ],
  WILDLIFE: [
    { name: "Binoculars", category: "GEAR", quantity: 1 },
    { name: "Camera and spare batteries", category: "ELECTRONICS", quantity: 1 },
    { name: "Neutral-coloured clothes", category: "CLOTHES", quantity: 2 },
    { name: "Long-sleeved shirt", category: "CLOTHES", quantity: 1 },
    { name: "Insect repellent", category: "HEALTH", quantity: 1 },
  ],
  FAMILY: [
    { name: "Children's medicines", category: "HEALTH", quantity: 1 },
    { name: "Snacks for the kids", category: "OTHER", quantity: 1 },
    { name: "Games and books for the journey", category: "OTHER", quantity: 1 },
    { name: "Wet wipes", category: "TOILETRIES", quantity: 1 },
  ],
};

/** Nights away from the trip's dates; a week when there are no dates yet */
export function nightsAway(startDate: string | null, endDate: string | null): number {
  if (!startDate || !endDate) return 7;
  const nights = Math.round((Date.parse(endDate) - Date.parse(startDate)) / 86_400_000);
  return Number.isFinite(nights) && nights >= 0 ? nights : 7;
}

/**
 * A starting list for this kind of trip: the basics, extras for each of the
 * trip's types, and everyday clothes scaled to its length (enough for about a
 * week, then wash). Duplicates are merged, keeping the larger quantity.
 */
export function suggestedPackingList(types: readonly TripType[], nights: number): PackingLine[] {
  const days = Math.max(1, nights + 1);
  const everyday: PackingLine[] = [
    { name: "Underwear", category: "CLOTHES", quantity: Math.min(days, 8) },
    { name: "Socks", category: "CLOTHES", quantity: Math.min(days, 8) },
    { name: "T-shirts or tops", category: "CLOTHES", quantity: Math.min(Math.ceil(days / 2) + 1, 6) },
  ];
  const longTrip: PackingLine[] = nights > 10 ? [{ name: "Travel wash or laundry sheets", category: "TOILETRIES", quantity: 1 }] : [];

  const lines = [...BASE.slice(0, 14), ...everyday, ...BASE.slice(14), ...types.flatMap((t) => BY_TYPE[t] ?? []), ...longTrip];
  return mergeLines(lines);
}

/** Same name (ignoring case and spacing) → one line with the larger quantity, first position kept */
export function mergeLines(lines: PackingLine[]): PackingLine[] {
  const byKey = new Map<string, PackingLine>();
  for (const line of lines) {
    const key = packingKey(line.name);
    const seen = byKey.get(key);
    if (seen) seen.quantity = Math.max(seen.quantity, line.quantity);
    else byKey.set(key, { ...line });
  }
  return [...byKey.values()];
}

export const packingKey = (name: string) => name.trim().toLowerCase().replace(/\s+/g, " ");

// First match wins, so more specific words come before general ones ("sun hat" is clothes, not toiletries).
const GUESSES: [PackingCategory, RegExp][] = [
  ["DOCUMENTS", /passport|\bvisa\b|\bid\b|ticket|insurance|bank card|credit card|\bcards?\b|cash|money|licen[cs]e|booking|\bpass\b|wallet|purse/i],
  ["HEALTH", /medic|pill|plaster|painkiller|paracetamol|ibuprofen|first.?aid|repellent|mosquito|vitamin|contact lens|earplug|eye mask|inhaler|antihistamine|malaria/i],
  ["CLOTHES", /shirt|\btops?\b|trouser|jeans|shorts|sock|underwear|pants|bra\b|jacket|jumper|fleece|hoodie|dress|skirt|shoe|boot|trainer|sandal|flip.?flop|\bhat\b|\bcap\b|glove|scarf|swim|bikini|pyjama|sleepwear|thermal|coat|belt|sunglasses|legging|outfit|clothes/i],
  ["TOILETRIES", /tooth|shampoo|conditioner|soap|shower gel|deodorant|razor|shav|sun ?cream|sunscreen|spf|after.?sun|lip balm|moisturi|make.?up|hairbrush|comb|tissues|wipes|travel wash|toiletr/i],
  ["ELECTRONICS", /charger|cable|adapter|phone|headphone|earbud|camera|power ?bank|kindle|e-?reader|laptop|tablet|torch|batter|lights?\b|plug|usb/i],
  ["GEAR", /tent|sleeping bag|sleeping mat|stove|pole|helmet|lock\b|padlock|bottle|binocular|goggle|towel|umbrella|bag\b|backpack|rucksack|cube|pillow|pump|repair|knife|multi-?tool|sunglass case|map\b/i],
];

/** A sensible category for something typed in, so quick-adding doesn't need a choice */
export function guessPackingCategory(name: string): PackingCategory {
  for (const [category, re] of GUESSES) if (re.test(name)) return category;
  return "OTHER";
}

type Packable = { category: PackingCategory; name: string; packed: boolean; createdAt?: string };

/** Lines in category order, in the order they were added within each */
export function groupPacking<T extends Packable>(items: T[]): { category: PackingCategory; items: T[] }[] {
  return PACKING_CATEGORIES.map((category) => ({ category, items: items.filter((i) => i.category === category) })).filter(
    (g) => g.items.length > 0,
  );
}

export function packingProgress(items: { packed: boolean }[]): { packed: number; total: number } {
  return { packed: items.filter((i) => i.packed).length, total: items.length };
}

/** "a 6-night hiking trip", "a 3-night city break", "a trip like this" (no dates): for the "suggest a list" text */
export function packingTripLabel(typeLabel: string | null, nights: number | null): string {
  const kind = !typeLabel ? "trip" : /(trip|break|journey)$/i.test(typeLabel) ? typeLabel.toLowerCase() : `${typeLabel.toLowerCase()} trip`;
  if (nights === null) return `a ${kind} like this`;
  return nights === 0 ? `a day ${kind}` : `a ${nights}-night ${kind}`;
}
