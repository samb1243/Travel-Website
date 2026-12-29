"use client";

import { useEffect, useMemo, useState, useSyncExternalStore, useTransition, type FormEvent } from "react";
import { toast } from "sonner";
import { ChevronDownIcon, CloudOffIcon, PlusIcon, RefreshCwIcon } from "lucide-react";
import { SubmitButton } from "@/components/auth/form-bits";
import { ResponsiveSheet } from "@/components/builder/responsive-sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CURRENCIES } from "@/lib/currencies";
import { addDays, parseDateOnly, toDateOnly } from "@/lib/dates";
import { formatDate } from "@/lib/format";
import { formatMoney } from "@/lib/money";
import { defaultSpendDate, SPEND_CATEGORIES, SPEND_META, summariseSpending } from "@/lib/spending";
import { dequeue, enqueue, parseQueue, readQueueRaw, subscribeQueue, type QueuedExpense } from "@/lib/spend-queue";
import { cn } from "@/lib/utils";
import type { SpendCategory } from "@/generated/prisma/enums";
import { addExpense, deleteExpense, updateExpense } from "@/server/actions/spending";
import type { ExpenseRow } from "@/server/spending";
import { useIds } from "@/lib/use-ids";

type Person = { id: string; name: string };
/** An entry on screen: saved, or waiting on this device to be sent */
type Row = ExpenseRow & { waiting?: boolean };

export type SpendingCardData = { entries: ExpenseRow[]; viewerId: string; people: Person[] };

/**
 * "Spent on the trip": quick-add what you spend while travelling, daily
 * totals, and what's left of the budget per day. With no connection, new
 * entries wait on this device and are sent when it's back.
 */
export function SpendingCard({
  tripId,
  currency,
  today,
  startDate,
  endDate,
  budget,
  planned,
  data,
}: {
  tripId: string;
  currency: string;
  /** "YYYY-MM-DD", from the server so server and browser agree */
  today: string;
  startDate: string | null;
  endDate: string | null;
  budget: number | null;
  /** The planned bookings' total, in the trip's currency */
  planned: number;
  data: SpendingCardData;
}) {
  const ids = useIds();
  const { viewerId, people } = data;
  const together = people.length > 1;
  const money = (n: number, c = currency) => formatMoney(n, c);
  const [editing, setEditing] = useState<ExpenseRow | null>(null);
  const [sending, startSending] = useTransition();

  // Entries waiting on this device (offline), for this trip and this account only
  const raw = useSyncExternalStore(subscribeQueue, readQueueRaw, () => null);
  const savedIds = useMemo(() => new Set(data.entries.map((e) => e.clientId)), [data.entries]);
  const waiting = useMemo(
    () => parseQueue(raw, viewerId).filter((q) => q.tripId === tripId && !savedIds.has(q.input.clientId)),
    [raw, viewerId, tripId, savedIds],
  );

  // Send waiting entries now, and whenever the connection comes back
  useEffect(() => {
    let running = false;
    async function flush() {
      if (running || !navigator.onLine) return;
      running = true;
      try {
        for (const q of parseQueue(readQueueRaw(), viewerId).filter((e) => e.tripId === tripId)) {
          const r = await addExpense(tripId, q.input);
          if (r.ok) dequeue(viewerId, q.input.clientId);
          else {
            // Not a connection problem: it won't work next time either
            dequeue(viewerId, q.input.clientId);
            toast.error(`Couldn't add ${q.input.note || money(Number(q.input.amount), q.input.currency)}: ${r.message}`);
          }
        }
      } catch {
        // Still offline, or the server didn't answer: try again later
      } finally {
        running = false;
      }
    }
    void flush();
    window.addEventListener("online", flush);
    return () => window.removeEventListener("online", flush);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- money() only formats an error message
  }, [tripId, viewerId]);

  const rows: Row[] = [
    ...waiting.map((q) => queuedRow(q, currency, viewerId)),
    ...data.entries,
  ].sort((a, b) => (a.spentOn < b.spentOn ? 1 : a.spentOn > b.spentOn ? -1 : 0));
  const s = summariseSpending(rows, { today, startDate, endDate, budget, planned });
  const nameOf = (id: string | null) => (!id ? null : id === viewerId ? "You" : (people.find((p) => p.id === id)?.name.split(" ")[0] ?? "Someone who left"));

  function dayLabel(date: string) {
    if (date === today) return "Today";
    if (date === toDateOnly(addDays(parseDateOnly(today), -1))) return "Yesterday";
    return formatDate(parseDateOnly(date), { weekday: true });
  }

  return (
    <section className="space-y-4 rounded-2xl border bg-card p-4 lg:col-span-2" aria-labelledby={ids("spending-heading")}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id={ids("spending-heading")} className="text-sm font-semibold text-muted-foreground">
            Spent on the trip
          </h2>
          <p className="font-heading text-3xl font-extrabold tabular-nums">{money(s.total)}</p>
        </div>
        {s.perDay !== null ? (
          <div className="text-right text-sm">
            <p className="font-semibold tabular-nums">{formatMoney(s.perDay, currency, { compact: true })}</p>
            <p className="text-muted-foreground">a day so far</p>
          </div>
        ) : null}
      </div>

      {s.left ? (
        <p className={cn("rounded-xl px-3 py-2 text-sm", s.left.amount < 0 ? "bg-red-500/10 text-red-700 dark:text-red-300" : "bg-muted")}>
          {s.left.amount < 0 ? (
            <>
              <span className="font-semibold">{money(-s.left.amount)} over budget</span> with bookings and spending together.
            </>
          ) : (
            <>
              <span className="font-semibold">{money(s.left.amount)} left to spend</span> after bookings
              {s.left.perDay !== null && s.left.days ? (
                <>
                  : about <span className="font-semibold">{formatMoney(s.left.perDay, currency, { compact: true })} a day</span> for{" "}
                  {s.left.days === 1 ? "the last day" : `${s.left.days} days`}
                </>
              ) : null}
              .
            </>
          )}
        </p>
      ) : null}

      <AddExpense tripId={tripId} currency={currency} defaultDate={defaultSpendDate(today, startDate, endDate)} viewerId={viewerId} people={people} />

      {waiting.length ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed px-3 py-2 text-sm">
          <span className="flex items-center gap-2">
            <CloudOffIcon className="size-4 shrink-0" aria-hidden />
            {waiting.length === 1 ? "1 entry is" : `${waiting.length} entries are`} saved on this device, waiting to be sent.
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-9"
            disabled={sending}
            onClick={() => startSending(() => void window.dispatchEvent(new Event("online")))}
          >
            <RefreshCwIcon aria-hidden /> Send now
          </Button>
        </div>
      ) : null}

      {s.days.length ? (
        <div className="space-y-4">
          {s.byCategory.length > 1 ? (
            <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground" aria-label="By kind">
              {s.byCategory.map((c) => (
                <li key={c.category}>
                  <span aria-hidden>{SPEND_META[c.category].emoji}</span> {SPEND_META[c.category].label}{" "}
                  <span className="font-semibold text-foreground tabular-nums">{formatMoney(c.total, currency, { compact: true })}</span>
                </li>
              ))}
            </ul>
          ) : null}
          {s.days.map((day) => (
            <div key={day.date} className="space-y-1.5">
              <h3 className="flex items-baseline justify-between px-1 text-sm font-semibold">
                {dayLabel(day.date)}
                <span className="tabular-nums">{money(day.total)}</span>
              </h3>
              <ul className="divide-y overflow-hidden rounded-xl border">
                {day.entries.map((e) => (
                  <li key={e.clientId}>
                    <button
                      type="button"
                      disabled={e.waiting}
                      onClick={() => setEditing(e)}
                      className="flex min-h-12 w-full items-center gap-3 px-3 py-2 text-left hover:bg-accent/40 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:cursor-default"
                    >
                      <span aria-hidden className="text-lg">
                        {SPEND_META[e.category].emoji}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate">{e.note ?? SPEND_META[e.category].label}</span>
                        {e.waiting || together ? (
                          <span className="block text-xs text-muted-foreground">
                            {e.waiting ? "Waiting to send" : `${nameOf(e.paidById) ?? "Nobody"} paid${e.splitWith.length ? `, split ${e.splitWith.length} ways` : ""}`}
                          </span>
                        ) : null}
                      </span>
                      <span className="shrink-0 text-right tabular-nums">
                        <span className="block font-semibold">{money(e.amount, e.currency)}</span>
                        {e.currency !== currency && e.amountInTripCurrency !== null ? (
                          <span className="block text-xs text-muted-foreground">{money(e.amountInTripCurrency)}</span>
                        ) : null}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          Add what you spend as you go (coffee, taxis, tickets) to see your daily spending{budget !== null ? " and what's left of the budget" : ""}.
          {together ? " It counts towards who owes what." : ""}
        </p>
      )}

      <ResponsiveSheet open={editing !== null} onOpenChange={(o) => !o && setEditing(null)} title="Change spending">
        {editing ? (
          <EditExpense key={editing.id} entry={editing} tripCurrency={currency} viewerId={viewerId} people={people} onDone={() => setEditing(null)} />
        ) : null}
      </ResponsiveSheet>
    </section>
  );
}

function queuedRow(q: QueuedExpense, tripCurrency: string, viewerId: string): Row {
  const amount = Number(String(q.input.amount).replace(",", "."));
  const cur = String(q.input.currency);
  return {
    id: `waiting-${q.input.clientId}`,
    clientId: q.input.clientId,
    amount,
    currency: cur,
    // Other currencies are converted once it's sent
    amountInTripCurrency: cur === tripCurrency && Number.isFinite(amount) ? amount : null,
    category: (q.input.category ?? "OTHER") as SpendCategory,
    note: q.input.note ? String(q.input.note) : null,
    spentOn: String(q.input.spentOn),
    paidById: q.input.paidById ?? viewerId,
    splitWith: q.input.splitWith ?? [],
    createdById: viewerId,
    waiting: true,
  };
}

// --- Adding ------------------------------------------------------------------

function AddExpense({
  tripId,
  currency: tripCurrency,
  defaultDate,
  viewerId,
  people,
}: {
  tripId: string;
  currency: string;
  defaultDate: string;
  viewerId: string;
  people: Person[];
}) {
  const ids = useIds();
  const together = people.length > 1;
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [category, setCategory] = useState<SpendCategory>("FOOD");
  // Kept between entries: abroad, you'll pay in the same currency all day
  const [currency, setCurrency] = useState(tripCurrency);
  const [spentOn, setSpentOn] = useState(defaultDate);
  const [paidById, setPaidById] = useState(viewerId);
  const [splitWith, setSplitWith] = useState<string[]>([]);
  const [more, setMore] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, start] = useTransition();

  function submit(e: FormEvent) {
    e.preventDefault();
    const input = { clientId: crypto.randomUUID(), amount, currency, category, note, spentOn, paidById, splitWith };
    const reset = () => {
      setAmount("");
      setNote("");
      setErrors({});
    };
    // No connection: keep it on this device and send it later
    const keepForLater = () => {
      if (enqueue(viewerId, tripId, input)) {
        reset();
        toast.success("Saved on this device. It'll be sent when you're back online.");
      } else {
        toast.error("Couldn't save it on this device. Try again when you're online.");
      }
    };
    if (!navigator.onLine) return keepForLater();
    start(async () => {
      try {
        const r = await addExpense(tripId, input);
        if (r.ok) reset();
        else setErrors(r.errors ?? { form: r.message });
      } catch {
        keepForLater();
      }
    });
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-3 rounded-xl border bg-background/50 p-3" aria-label="Add spending">
      <div className="grid grid-cols-[1fr_6.5rem] gap-2">
        <div className="space-y-1">
          <Label htmlFor={ids("spend-amount")} className="sr-only">
            Amount
          </Label>
          <Input
            id={ids("spend-amount")}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            inputMode="decimal"
            autoComplete="off"
            placeholder="Amount"
            aria-invalid={errors.amount ? true : undefined}
            aria-describedby={errors.amount ? "spend-amount-error" : undefined}
            className="h-12 text-lg font-semibold tabular-nums"
          />
          {errors.amount ? (
            <p id={ids("spend-amount-error")} className="text-sm text-destructive">
              {errors.amount}
            </p>
          ) : null}
        </div>
        <CurrencySelect id={ids("spend-currency")} value={currency} onChange={setCurrency} />
      </div>
      <div className="space-y-1">
        <Label htmlFor={ids("spend-note")} className="sr-only">
          What for (optional)
        </Label>
        <Input
          id={ids("spend-note")}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={80}
          autoComplete="off"
          placeholder="What for? e.g. Coffee (optional)"
          className="h-11 text-ellipsis"
        />
        {errors.note ? <p className="text-sm text-destructive">{errors.note}</p> : null}
      </div>
      <CategoryChips value={category} onChange={setCategory} />

      <button
        type="button"
        aria-expanded={more}
        onClick={() => setMore((m) => !m)}
        // The padding replaces the gaps above and below: a taller tap area, same look
        className="-mt-3 mb-0 flex items-center gap-1 py-3 text-sm font-semibold text-muted-foreground hover:text-foreground"
      >
        <ChevronDownIcon className={cn("size-4 transition-transform", more && "rotate-180")} aria-hidden />
        {more ? "Fewer options" : together ? "Date, who paid and split" : "Date"}
      </button>
      {more ? (
        <div className="space-y-3">
          <DateField id={ids("spend-date")} value={spentOn} onChange={setSpentOn} error={errors.spentOn} />
          {together ? (
            <WhoPaid people={people} viewerId={viewerId} paidById={paidById} onPaidBy={setPaidById} splitWith={splitWith} onSplit={setSplitWith} />
          ) : null}
        </div>
      ) : null}

      {errors.form || errors.paidById || errors.splitWith || errors.currency ? (
        <p className="text-sm text-destructive">{errors.form ?? errors.paidById ?? errors.splitWith ?? errors.currency}</p>
      ) : null}
      <Button type="submit" size="lg" className="h-12 w-full" disabled={pending || !amount.trim()}>
        <PlusIcon aria-hidden /> Add spending
      </Button>
    </form>
  );
}

// --- Changing ----------------------------------------------------------------

function EditExpense({
  entry,
  tripCurrency,
  viewerId,
  people,
  onDone,
}: {
  entry: ExpenseRow;
  tripCurrency: string;
  viewerId: string;
  people: Person[];
  onDone: () => void;
}) {
  const ids = useIds();
  const together = people.length > 1;
  const [amount, setAmount] = useState(String(entry.amount));
  const [currency, setCurrency] = useState(entry.currency);
  const [category, setCategory] = useState<SpendCategory>(entry.category);
  const [note, setNote] = useState(entry.note ?? "");
  const [spentOn, setSpentOn] = useState(entry.spentOn);
  const [paidById, setPaidById] = useState(entry.paidById ?? viewerId);
  const [splitWith, setSplitWith] = useState(entry.splitWith);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, start] = useTransition();

  function submit(e: FormEvent) {
    e.preventDefault();
    start(async () => {
      const r = await updateExpense(entry.id, { amount, currency, category, note, spentOn, paidById, splitWith });
      if (r.ok) onDone();
      else setErrors(r.errors ?? { form: r.message });
    });
  }

  function remove() {
    start(async () => {
      const r = await deleteExpense(entry.id);
      if (r.ok) {
        toast.success("Removed");
        onDone();
      } else toast.error(r.message);
    });
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <div className="grid grid-cols-[1fr_6.5rem] gap-2">
        <div className="space-y-2">
          <Label htmlFor={ids("edit-spend-amount")}>Amount</Label>
          <Input
            id={ids("edit-spend-amount")}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            inputMode="decimal"
            aria-invalid={errors.amount ? true : undefined}
            className="h-12 text-base"
          />
          {errors.amount ? <p className="text-sm text-destructive">{errors.amount}</p> : null}
        </div>
        <div className="space-y-2">
          <Label htmlFor={ids("edit-spend-currency")}>Currency</Label>
          <CurrencySelect id={ids("edit-spend-currency")} value={currency} onChange={setCurrency} />
        </div>
      </div>
      {currency !== tripCurrency ? (
        <p className="-mt-2 text-sm text-muted-foreground">Counted in {tripCurrency} at today&apos;s rate.</p>
      ) : null}
      <div className="space-y-2">
        <Label htmlFor={ids("edit-spend-note")}>What for</Label>
        <Input id={ids("edit-spend-note")} value={note} onChange={(e) => setNote(e.target.value)} maxLength={80} className="h-12 text-base" />
        {errors.note ? <p className="text-sm text-destructive">{errors.note}</p> : null}
      </div>
      <CategoryChips value={category} onChange={setCategory} />
      <DateField id={ids("edit-spend-date")} value={spentOn} onChange={setSpentOn} error={errors.spentOn} />
      {together ? (
        <WhoPaid people={people} viewerId={viewerId} paidById={paidById} onPaidBy={setPaidById} splitWith={splitWith} onSplit={setSplitWith} />
      ) : null}
      {errors.form || errors.paidById || errors.splitWith ? (
        <p className="text-sm text-destructive">{errors.form ?? errors.paidById ?? errors.splitWith}</p>
      ) : null}
      <SubmitButton pending={pending}>Save</SubmitButton>
      <Button type="button" variant="ghost" className="h-11 w-full text-destructive hover:text-destructive" disabled={pending} onClick={remove}>
        Remove
      </Button>
    </form>
  );
}

// --- Shared bits -------------------------------------------------------------

function CurrencySelect({ id, value, onChange }: { id: string; value: string; onChange: (v: string) => void }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger id={id} aria-label="Currency" className="w-full text-base font-semibold data-[size=default]:h-12 md:text-sm">
        <SelectValue>{value}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        {CURRENCIES.map((c) => (
          <SelectItem key={c.code} value={c.code} className="min-h-10">
            <span className="font-semibold">{c.code}</span>
            <span className="text-muted-foreground">{c.name}</span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function CategoryChips({ value, onChange }: { value: SpendCategory; onChange: (v: SpendCategory) => void }) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Kind of spending">
      {SPEND_CATEGORIES.map((c) => (
        <button
          key={c}
          type="button"
          aria-pressed={value === c}
          onClick={() => onChange(c)}
          className={cn(
            "inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3 text-sm font-medium transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
            value === c ? "border-primary bg-primary text-primary-foreground" : "bg-background text-muted-foreground hover:bg-accent",
          )}
        >
          <span aria-hidden>{SPEND_META[c].emoji}</span>
          {SPEND_META[c].label}
        </button>
      ))}
    </div>
  );
}

function DateField({ id, value, onChange, error }: { id: string; value: string; onChange: (v: string) => void; error?: string }) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>Date</Label>
      <Input id={id} type="date" value={value} onChange={(e) => onChange(e.target.value)} aria-invalid={error ? true : undefined} className="h-12 text-base" />
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </div>
  );
}

function WhoPaid({
  people,
  viewerId,
  paidById,
  onPaidBy,
  splitWith,
  onSplit,
}: {
  people: Person[];
  viewerId: string;
  paidById: string;
  onPaidBy: (id: string) => void;
  splitWith: string[];
  onSplit: (ids: string[]) => void;
}) {
  const ids = useIds();
  const nameOf = (p: Person) => (p.id === viewerId ? "You" : p.name);
  // Empty = everyone; switching someone off lists the rest
  const on = (id: string) => splitWith.length === 0 || splitWith.includes(id);
  function toggle(id: string) {
    const current = splitWith.length ? splitWith : people.map((p) => p.id);
    const next = current.includes(id) ? current.filter((x) => x !== id) : [...current, id];
    if (next.length === 0) return; // someone has to share it
    onSplit(next.length === people.length ? [] : next);
  }
  return (
    <div className="space-y-3">
      <div className="space-y-2">
        <Label htmlFor={ids("paid-by")}>Who paid</Label>
        <Select value={paidById} onValueChange={onPaidBy}>
          <SelectTrigger id={ids("paid-by")} className="w-full text-base data-[size=default]:h-12 md:text-sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {people.map((p) => (
              <SelectItem key={p.id} value={p.id} className="min-h-11">
                {nameOf(p)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <p className="text-sm font-medium" id={ids("split-label")}>
          Split between
        </p>
        <div className="flex flex-wrap gap-2" role="group" aria-labelledby={ids("split-label")}>
          {people.map((p) => (
            <button
              key={p.id}
              type="button"
              aria-pressed={on(p.id)}
              onClick={() => toggle(p.id)}
              className={cn(
                "min-h-10 rounded-full border px-3.5 text-sm font-medium transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                on(p.id) ? "border-primary bg-primary text-primary-foreground" : "bg-background text-muted-foreground hover:bg-accent",
              )}
            >
              {nameOf(p)}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
