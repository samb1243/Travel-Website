// Spending on the trip: only the trip's planners can add or change it, an
// entry sent twice (after being offline) is added once, it counts towards who
// owes what, and it never leaves the group.

import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it } from "vitest";
import type { CurrentUser } from "@/server/session";
import { addExpense, deleteExpense, updateExpense } from "@/server/actions/spending";
import { copyTrip } from "@/server/actions/sharing";
import { getSharedTrip } from "@/server/shared-trips";
import { getTripSpending } from "@/server/spending";
import { summariseSplit } from "@/lib/split";
import { getTripSplit } from "@/server/split";
import { RedirectError } from "./errors";
import { db, expectNotFound, makeTrip, makeUser, signInAs } from "./helpers";

let owner: CurrentUser;
let friend: CurrentUser;
let stranger: CurrentUser;
let f: Awaited<ReturnType<typeof makeTrip>>;

const entry = (over: Record<string, unknown> = {}) => ({
  clientId: randomUUID(),
  amount: "12.50",
  currency: "EUR",
  category: "FOOD" as const,
  note: "Lunch",
  spentOn: "2027-05-02",
  ...over,
});

beforeEach(async () => {
  owner = await makeUser("Maya");
  friend = await makeUser("Ben");
  stranger = await makeUser("Stranger");
  f = await makeTrip(owner.id, "PUBLIC");
  await db.tripMember.create({ data: { tripId: f.trip.id, userId: friend.id } });
});

describe("adding spending", () => {
  it("records it, paid by whoever adds it unless they say otherwise", async () => {
    signInAs(friend);
    expect(await addExpense(f.trip.id, entry())).toEqual({ ok: true });
    expect(await addExpense(f.trip.id, entry({ note: "Taxi", paidById: owner.id, splitWith: [owner.id] }))).toEqual({ ok: true });
    const rows = await getTripSpending(f.trip.id, "EUR");
    expect(rows.map((r) => [r.note, r.amount, r.paidById, r.splitWith])).toEqual(
      expect.arrayContaining([
        ["Lunch", 12.5, friend.id, []],
        ["Taxi", 12.5, owner.id, [owner.id]],
      ]),
    );
  });

  it("adds an entry once, however many times it's sent", async () => {
    signInAs(owner);
    const same = entry();
    await Promise.all([addExpense(f.trip.id, same), addExpense(f.trip.id, same)]);
    expect(await addExpense(f.trip.id, same)).toEqual({ ok: true });
    expect(await db.expense.count({ where: { tripId: f.trip.id } })).toBe(1);
  });

  it("converts other currencies into the trip's", async () => {
    signInAs(owner);
    await addExpense(f.trip.id, entry({ amount: "1000", currency: "CZK" }));
    const [row] = await getTripSpending(f.trip.id, "EUR");
    expect(row).toMatchObject({ amount: 1000, currency: "CZK" });
    expect(row.amountInTripCurrency).toBeGreaterThan(10);
    expect(row.amountInTripCurrency).toBeLessThan(100);
  });

  it("checks amounts, dates and people", async () => {
    signInAs(owner);
    expect(await addExpense(f.trip.id, entry({ amount: "-4" }))).toMatchObject({ ok: false, errors: { amount: expect.any(String) } });
    expect(await addExpense(f.trip.id, entry({ amount: "lots" }))).toMatchObject({ ok: false, errors: { amount: expect.any(String) } });
    expect(await addExpense(f.trip.id, entry({ currency: "ZZZ" }))).toMatchObject({ ok: false, errors: { currency: expect.any(String) } });
    expect(await addExpense(f.trip.id, entry({ spentOn: "2027-02-30" }))).toMatchObject({ ok: false, errors: { spentOn: expect.any(String) } });
    expect(await addExpense(f.trip.id, entry({ clientId: "not-a-uuid" }))).toMatchObject({ ok: false });
    expect(await addExpense(f.trip.id, entry({ paidById: stranger.id }))).toMatchObject({ ok: false, errors: { paidById: expect.any(String) } });
    expect(await addExpense(f.trip.id, entry({ splitWith: [stranger.id] }))).toMatchObject({ ok: false, errors: { splitWith: expect.any(String) } });
    expect(await db.expense.count({ where: { tripId: f.trip.id } })).toBe(0);
  });
});

describe("who can", () => {
  it("only the trip's planners can add, change or remove spending", async () => {
    signInAs(owner);
    await addExpense(f.trip.id, entry());
    const { id } = await db.expense.findFirstOrThrow({ where: { tripId: f.trip.id } });

    signInAs(stranger);
    await expectNotFound(addExpense(f.trip.id, entry()));
    await expectNotFound(updateExpense(id, entry({ amount: "1" })));
    await expectNotFound(deleteExpense(id));
    expect(await db.expense.findUniqueOrThrow({ where: { id } })).toMatchObject({ note: "Lunch" });

    signInAs(null);
    await expect(addExpense(f.trip.id, entry())).rejects.toBeInstanceOf(RedirectError);
    await expect(deleteExpense(id)).rejects.toBeInstanceOf(RedirectError);

    signInAs(friend);
    expect(await updateExpense(id, entry({ amount: "20", note: "Big lunch" }))).toEqual({ ok: true });
    expect(Number((await db.expense.findUniqueOrThrow({ where: { id } })).amount)).toBe(20);
    expect(await deleteExpense(id)).toEqual({ ok: true });
    expect(await db.expense.count({ where: { tripId: f.trip.id } })).toBe(0);
  });
});

describe("splitting and privacy", () => {
  it("counts towards who owes what", async () => {
    signInAs(owner);
    await addExpense(f.trip.id, entry({ amount: "30" })); // Maya paid, split between both
    const split = await getTripSplit(f.trip.id);
    const rows = await getTripSpending(f.trip.id, "EUR");
    const s = summariseSplit(split.people, rows.map((r) => ({ amount: r.amountInTripCurrency ?? 0, paidById: r.paidById, splitWith: r.splitWith })));
    expect(s.transfers).toEqual([{ fromId: friend.id, toId: owner.id, amount: 15 }]);
  });

  it("never shows on the shared page or comes along when the trip is copied", async () => {
    signInAs(owner);
    await addExpense(f.trip.id, entry({ note: "Secret cocktails" }));

    signInAs(null);
    const shared = await getSharedTrip(f.trip.slug, null);
    expect(shared).toBeTruthy();
    expect(JSON.stringify(shared)).not.toContain("Secret cocktails");

    signInAs(stranger);
    const err = await copyTrip(f.trip.id, { startDate: "" }).then(
      () => null,
      (e: unknown) => e,
    );
    const copyId = (err as RedirectError).url.match(/^\/trips\/([^?]+)/)![1];
    expect(await db.expense.count({ where: { tripId: copyId } })).toBe(0);
  });
});
