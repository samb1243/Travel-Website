import { describe, expect, it } from "vitest";
import { defaultSpendDate, summariseSpending } from "./spending";
import { dequeue, enqueue, queuedFor, SPEND_QUEUE_KEY } from "./spend-queue";
import { expenseSchema, spendAmount } from "./validation/spending";

const e = (spentOn: string, amount: number, category: "FOOD" | "TRANSPORT" = "FOOD") => ({ spentOn, amountInTripCurrency: amount, category });
const trip = { startDate: "2027-05-14", endDate: "2027-05-27", budget: 3000, planned: 2000 };

describe("summariseSpending", () => {
  it("totals by day (newest first) and by category, to the cent", () => {
    const s = summariseSpending([e("2027-05-15", 4.5), e("2027-05-14", 0.1), e("2027-05-15", 12.2, "TRANSPORT"), e("2027-05-14", 0.2)], {
      ...trip,
      today: "2027-05-15",
    });
    expect(s.total).toBe(17);
    expect(s.days.map((d) => [d.date, d.total])).toEqual([
      ["2027-05-15", 16.7],
      ["2027-05-14", 0.3],
    ]);
    expect(s.byCategory.map((c) => c.category)).toEqual(["TRANSPORT", "FOOD"]);
    expect(s.perDay).toBe(8.5); // 2 days so far
  });

  it("works out what's left to spend per remaining day, today included", () => {
    // 3000 budget - 2000 bookings - 100 spent = 900 over 14 days (14th–27th)
    const before = summariseSpending([e("2027-05-01", 100)], { ...trip, today: "2027-05-01" });
    expect(before.left).toEqual({ amount: 900, days: 14, perDay: 64.28 });
    // On the 25th: 3 days left (25, 26, 27)
    const during = summariseSpending([e("2027-05-20", 100)], { ...trip, today: "2027-05-25" });
    expect(during.left).toEqual({ amount: 900, days: 3, perDay: 300 });
    // Over budget, or the trip has ended: no daily amount
    expect(summariseSpending([e("2027-05-20", 1200)], { ...trip, today: "2027-05-25" }).left).toEqual({ amount: -200, days: 3, perDay: null });
    expect(summariseSpending([], { ...trip, today: "2027-06-01" }).left).toEqual({ amount: 1000, days: null, perDay: null });
    expect(summariseSpending([], { ...trip, budget: null, today: "2027-05-20" }).left).toBeNull();
  });

  it("dates new entries within the trip", () => {
    expect(defaultSpendDate("2027-05-20", trip.startDate, trip.endDate)).toBe("2027-05-20");
    expect(defaultSpendDate("2027-04-01", trip.startDate, trip.endDate)).toBe("2027-05-14");
    expect(defaultSpendDate("2027-07-01", trip.startDate, trip.endDate)).toBe("2027-05-27");
    expect(defaultSpendDate("2027-07-01", null, null)).toBe("2027-07-01");
  });
});

describe("amounts", () => {
  it.each([
    ["4.50", 4.5],
    ["4,50", 4.5],
    ["1,250", 1250],
    ["1 250.80", 1250.8],
    [12, 12],
  ])("%s → %s", (input, out) => {
    expect(spendAmount.parse(input)).toBe(out);
  });

  it.each(["", "0", "-3", "abc", "4.567", "2000000"])("rejects %s", (input) => {
    expect(spendAmount.safeParse(input).success).toBe(false);
  });

  it("checks the rest of an entry", () => {
    const ok = { amount: "3", currency: "EUR", spentOn: "2027-05-15" };
    expect(expenseSchema.safeParse(ok).success).toBe(true);
    expect(expenseSchema.safeParse({ ...ok, currency: "XXX" }).success).toBe(false);
    expect(expenseSchema.safeParse({ ...ok, spentOn: "2027-02-30" }).success).toBe(false);
    expect(expenseSchema.safeParse({ ...ok, spentOn: "" }).success).toBe(false);
    expect(expenseSchema.safeParse({ ...ok, note: "x".repeat(81) }).success).toBe(false);
    expect(expenseSchema.parse({ ...ok, splitWith: ["a", "a", "b"] }).splitWith).toEqual(["a", "b"]);
  });
});

describe("offline queue", () => {
  const memory = () => {
    const data = new Map<string, string>();
    return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v), removeItem: (k: string) => void data.delete(k), data };
  };
  const input = (clientId: string) => ({ clientId, amount: "3", currency: "EUR", spentOn: "2027-05-15" });

  it("keeps entries per trip until sent, once each", () => {
    const store = memory();
    enqueue("u1", "t1", input("a"), store, 1);
    enqueue("u1", "t2", input("b"), store, 2);
    enqueue("u1", "t1", input("a"), store, 3); // same entry again: still one
    expect(queuedFor("u1", "t1", store).map((q) => q.input.clientId)).toEqual(["a"]);
    dequeue("u1", "a", store);
    expect(queuedFor("u1", "t1", store)).toEqual([]);
    expect(queuedFor("u1", "t2", store)).toHaveLength(1);
  });

  it("never shows one account's entries to another, and survives junk", () => {
    const store = memory();
    enqueue("u1", "t1", input("a"), store);
    expect(queuedFor("u2", "t1", store)).toEqual([]);
    enqueue("u2", "t1", input("b"), store); // u1's leftovers are dropped
    expect(queuedFor("u1", "t1", store)).toEqual([]);
    store.setItem(SPEND_QUEUE_KEY, "{not json");
    expect(queuedFor("u2", "t1", store)).toEqual([]);
    expect(enqueue("u2", "t1", input("c"), null)).toBe(false);
  });
});
