// Spending entries added without a connection wait here, in the browser's own
// storage, until they can be sent. One account's queue at a time: when someone
// else logs in on the device, or at logout, it's emptied (see clearOffline).
// Each entry carries its own id, so sending it twice adds it once.

import type { NewExpenseInput } from "@/lib/validation/spending";

export const SPEND_QUEUE_KEY = "tripster-spend-queue";

export type QueuedExpense = { tripId: string; input: NewExpenseInput & { clientId: string }; queuedAt: number };
type Stored = { userId: string; entries: QueuedExpense[] };

type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function storage(): StorageLike | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null; // blocked (private mode, site data off)
  }
}

function read(userId: string, store: StorageLike | null): QueuedExpense[] {
  if (!store) return [];
  try {
    return parseQueue(store.getItem(SPEND_QUEUE_KEY), userId);
  } catch {
    return [];
  }
}

/** The stored queue as written (a string, so React can tell when it changed) */
export function parseQueue(raw: string | null, userId: string): QueuedExpense[] {
  if (!raw) return [];
  try {
    const data = JSON.parse(raw) as Partial<Stored>;
    if (data.userId !== userId || !Array.isArray(data.entries)) return [];
    return data.entries.filter(
      (e): e is QueuedExpense =>
        !!e && typeof e.tripId === "string" && typeof e.input === "object" && e.input !== null && typeof e.input.clientId === "string",
    );
  } catch {
    return [];
  }
}

function write(userId: string, entries: QueuedExpense[], store: StorageLike | null) {
  if (!store) return;
  try {
    if (entries.length) store.setItem(SPEND_QUEUE_KEY, JSON.stringify({ userId, entries } satisfies Stored));
    else store.removeItem(SPEND_QUEUE_KEY);
  } catch {
    // Full or blocked: the entry stays on screen with an error instead
  }
  listeners.forEach((l) => l());
}

// For useSyncExternalStore: the screen updates when the queue changes, here or in another tab
const listeners = new Set<() => void>();
export function subscribeQueue(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => e.key === SPEND_QUEUE_KEY && listener();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}
export function readQueueRaw(): string | null {
  try {
    return storage()?.getItem(SPEND_QUEUE_KEY) ?? null;
  } catch {
    return null;
  }
}

/** Waiting entries for this trip, oldest first */
export function queuedFor(userId: string, tripId: string, store = storage()): QueuedExpense[] {
  return read(userId, store).filter((e) => e.tripId === tripId);
}

/** Adds an entry to wait (another account's leftovers are dropped). False if it couldn't be stored. */
export function enqueue(userId: string, tripId: string, input: QueuedExpense["input"], store = storage(), now = Date.now()): boolean {
  if (!store) return false;
  const entries = read(userId, store).filter((e) => e.input.clientId !== input.clientId);
  write(userId, [...entries, { tripId, input, queuedAt: now }], store);
  return read(userId, store).some((e) => e.input.clientId === input.clientId);
}

export function dequeue(userId: string, clientId: string, store = storage()) {
  write(userId, read(userId, store).filter((e) => e.input.clientId !== clientId), store);
}

/** At logout: nothing of this account's stays on the device */
export function clearSpendQueue(store = storage()) {
  try {
    store?.removeItem(SPEND_QUEUE_KEY);
  } catch {
    // nothing to clear
  }
  listeners.forEach((l) => l());
}
