"use client";

import { useOptimistic, useRef, useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";
import {
  BookmarkPlusIcon,
  CheckIcon,
  EllipsisVerticalIcon,
  ListRestartIcon,
  LuggageIcon,
  PencilIcon,
  PlusIcon,
  SparklesIcon,
  UsersIcon,
} from "lucide-react";
import { Field, SubmitButton } from "@/components/auth/form-bits";
import { ResponsiveSheet } from "@/components/builder/responsive-sheet";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { plural } from "@/lib/format";
import { groupPacking, guessPackingCategory, PACKING_CATEGORIES, PACKING_CATEGORY_LABEL, packingProgress } from "@/lib/packing";
import { cn } from "@/lib/utils";
import type { PackingCategory } from "@/generated/prisma/enums";
import {
  addPackingItem,
  deletePackingItem,
  savePackingList,
  setPacked,
  startPackingList,
  unpackAll,
  updatePackingItem,
} from "@/server/actions/packing";
import type { PackingData, PackingEntry } from "@/server/packing";
import { useIds } from "@/lib/use-ids";

type Person = { id: string; name: string };
type Change =
  | { kind: "packed"; id: string; packed: boolean }
  | { kind: "delete"; id: string }
  | { kind: "add"; entry: PackingEntry; shared: boolean }
  | { kind: "unpack"; viewerId: string };

const NOBODY = "nobody";

/**
 * The Checklist's packing view: your own list (only you see it) and, on a trip
 * planned together, the group's shared things with who's bringing each.
 */
export function PackingView({
  tripId,
  viewerId,
  people,
  data,
  suggestionFor,
}: {
  tripId: string;
  viewerId: string;
  /** Everyone planning the trip; more than one shows the shared list */
  people: Person[];
  data: PackingData;
  /** e.g. "a 6-night hiking trip", for the "suggested" button */
  suggestionFor: string;
}) {
  const ids = useIds();
  const together = people.length > 1;
  const [shown, change] = useOptimistic(data, (current, c: Change) => {
    const map = (fn: (e: PackingEntry, shared: boolean) => PackingEntry | null) => ({
      ...current,
      mine: current.mine.map((e) => fn(e, false)).filter((e): e is PackingEntry => e !== null),
      shared: current.shared.map((e) => fn(e, true)).filter((e): e is PackingEntry => e !== null),
    });
    switch (c.kind) {
      case "packed":
        return map((e) => (e.id === c.id ? { ...e, packed: c.packed } : e));
      case "delete":
        return map((e) => (e.id === c.id ? null : e));
      case "add":
        return c.shared ? { ...current, shared: [...current.shared, c.entry] } : { ...current, mine: [...current.mine, c.entry] };
      case "unpack":
        return map((e, shared) => (!shared || e.bringerId === c.viewerId ? { ...e, packed: false } : e));
    }
  });
  const [pending, startTransition] = useTransition();
  const [editing, setEditing] = useState<{ entry: PackingEntry; shared: boolean } | null>(null);

  const all = [...shown.mine, ...shown.shared];
  const progress = packingProgress(all);
  // Your own list is empty: offer to start it (even when the group already has shared things)
  const noOwnList = shown.mine.length === 0;

  function run(optimistic: Change | null, action: () => Promise<{ ok: boolean; message?: string }>, done?: string) {
    startTransition(async () => {
      if (optimistic) change(optimistic);
      try {
        const r = await action();
        if (!r.ok) {
          toast.error(r.message ?? "Couldn't save that. Try again.");
          return;
        }
        if (done) toast.success(done);
      } catch {
        toast.error("Couldn't save that. Check your connection and try again.");
      }
    });
  }

  function start(source: "suggested" | "saved") {
    startTransition(async () => {
      try {
        const r = await startPackingList(tripId, source);
        if (!r.ok) toast.error(r.message);
        else toast.success(r.added ? `Added ${plural(r.added, "thing")} to your list` : "You've got all of those already");
      } catch {
        toast.error("Couldn't add those. Check your connection and try again.");
      }
    });
  }

  return (
    <div className="space-y-6">
      {noOwnList ? (
        <section className="space-y-4 rounded-2xl border bg-card p-5 text-center" aria-labelledby={ids("packing-start")}>
          <LuggageIcon className="mx-auto size-8 text-muted-foreground" aria-hidden />
          <div className="space-y-1">
            <h2 id={ids("packing-start")} className="font-heading text-lg font-extrabold">
              Start your packing list
            </h2>
            <p className="text-sm text-muted-foreground">
              Begin with what most people take on {suggestionFor}, then add and remove things. Only you see your list.
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
            <Button size="lg" className="h-12" disabled={pending} onClick={() => start("suggested")}>
              <SparklesIcon aria-hidden /> Suggest a list
            </Button>
            {shown.savedCount ? (
              <Button size="lg" variant="outline" className="h-12" disabled={pending} onClick={() => start("saved")}>
                <BookmarkPlusIcon aria-hidden /> Use my saved list ({shown.savedCount})
              </Button>
            ) : null}
          </div>
          <p className="text-sm text-muted-foreground">Or type things in below.</p>
        </section>
      ) : null}
      {all.length ? (
        <div className="space-y-3 rounded-2xl border bg-card p-4">
          <div className="flex items-center justify-between gap-3">
            <p className="font-semibold" aria-live="polite">
              {progress.packed === progress.total ? (
                <span className="inline-flex items-center gap-1.5">
                  <CheckIcon className="size-4" aria-hidden /> All packed
                </span>
              ) : (
                <>
                  {progress.packed} of {plural(progress.total, "thing")} packed
                </>
              )}
            </p>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="size-11 shrink-0 rounded-lg" aria-label="Packing list options">
                  <EllipsisVerticalIcon aria-hidden />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onSelect={() => start("suggested")}>
                  <SparklesIcon /> Add suggestions for this trip
                </DropdownMenuItem>
                {shown.savedCount ? (
                  <DropdownMenuItem onSelect={() => start("saved")}>
                    <BookmarkPlusIcon /> Add my saved list
                  </DropdownMenuItem>
                ) : null}
                <DropdownMenuItem
                  disabled={!shown.mine.length}
                  onSelect={() => run(null, () => savePackingList(tripId), "Saved: start your next trip's list from it")}
                >
                  <BookmarkPlusIcon /> Save as my list for next time
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  disabled={!progress.packed}
                  onSelect={() => run({ kind: "unpack", viewerId }, () => unpackAll(tripId), "Everything unticked, ready to pack for home")}
                >
                  <ListRestartIcon /> Untick everything (for the way home)
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          <Progress value={progress.total ? (progress.packed / progress.total) * 100 : 0} className="h-2" aria-label="Packed" />
          <p className="text-sm text-muted-foreground">Tap a circle when it&apos;s in the bag. Tap a name to change it.</p>
        </div>
      ) : null}

      <AddForm tripId={tripId} together={together} onAdd={(entry, shared) => change({ kind: "add", entry, shared })} />

      {shown.mine.length ? (
        <PackingSection title="Your list" hint={together ? "Only you see this." : undefined}>
          {groupPacking(shown.mine).map((g) => (
            <PackingGroup key={g.category} category={g.category} items={g.items}>
              {g.items.map((e) => (
                <PackingRow
                  key={e.id}
                  entry={e}
                  onToggle={() => run({ kind: "packed", id: e.id, packed: !e.packed }, () => setPacked(e.id, !e.packed))}
                  onEdit={() => setEditing({ entry: e, shared: false })}
                />
              ))}
            </PackingGroup>
          ))}
        </PackingSection>
      ) : null}

      {together ? (
        <PackingSection title="Shared with the group" hint="Everyone planning the trip sees these. Say who's bringing each one.">
          {shown.shared.length ? (
            groupPacking(shown.shared).map((g) => (
              <PackingGroup key={g.category} category={g.category} items={g.items}>
                {g.items.map((e) => (
                  <PackingRow
                    key={e.id}
                    entry={e}
                    bringer={bringerLabel(e.bringerId, people, viewerId)}
                    onToggle={() => run({ kind: "packed", id: e.id, packed: !e.packed }, () => setPacked(e.id, !e.packed))}
                    onEdit={() => setEditing({ entry: e, shared: true })}
                  />
                ))}
              </PackingGroup>
            ))
          ) : (
            <p className="rounded-2xl border border-dashed p-4 text-sm text-muted-foreground">
              Nothing shared yet. Things one person brings for everyone, like a first aid kit or a tent, go here: switch on
              &ldquo;For the group&rdquo; when you add them.
            </p>
          )}
        </PackingSection>
      ) : null}

      <EditSheet
        state={editing}
        people={people}
        viewerId={viewerId}
        onClose={() => setEditing(null)}
        onDelete={(e) => {
          setEditing(null);
          run({ kind: "delete", id: e.id }, () => deletePackingItem(e.id), `Removed ${e.name}`);
        }}
      />
    </div>
  );
}

function bringerLabel(bringerId: string | null, people: Person[], viewerId: string): string {
  if (!bringerId) return "Nobody yet";
  if (bringerId === viewerId) return "You're bringing it";
  const name = people.find((p) => p.id === bringerId)?.name;
  return name ? `${name.split(" ")[0]} brings it` : "Nobody yet";
}

function PackingSection({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <div>
        <h2 className="font-heading text-lg font-extrabold">{title}</h2>
        {hint ? <p className="text-sm text-muted-foreground">{hint}</p> : null}
      </div>
      {children}
    </section>
  );
}

function PackingGroup({ category, items, children }: { category: PackingCategory; items: PackingEntry[]; children: React.ReactNode }) {
  const { packed, total } = packingProgress(items);
  return (
    <div className="space-y-1.5">
      <h3 className="flex items-baseline justify-between px-1 text-sm font-semibold">
        {PACKING_CATEGORY_LABEL[category]}
        <span className="font-normal text-muted-foreground tabular-nums">
          {packed}/{total}
        </span>
      </h3>
      <ul className="divide-y overflow-hidden rounded-2xl border bg-card">{children}</ul>
    </div>
  );
}

function PackingRow({
  entry,
  bringer,
  onToggle,
  onEdit,
}: {
  entry: PackingEntry;
  bringer?: string;
  onToggle: () => void;
  onEdit: () => void;
}) {
  const pendingAdd = entry.id.startsWith("new-");
  return (
    <li className="flex items-center gap-1 pr-2">
      <button
        type="button"
        role="checkbox"
        aria-checked={entry.packed}
        aria-label={`Packed: ${entry.name}`}
        disabled={pendingAdd}
        onClick={onToggle}
        className="grid size-12 shrink-0 place-items-center rounded-full focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        <span
          className={cn(
            "grid size-6 place-items-center rounded-full border-2 transition-colors",
            entry.packed ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground/50",
          )}
        >
          {entry.packed ? <CheckIcon className="size-3.5" strokeWidth={3} aria-hidden /> : null}
        </span>
      </button>
      <button
        type="button"
        onClick={onEdit}
        disabled={pendingAdd}
        className="flex min-h-12 min-w-0 flex-1 items-center gap-2 rounded-lg px-1 text-left focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        <span className={cn("min-w-0 flex-1", entry.packed && "text-muted-foreground line-through decoration-1")}>
          <span className="block truncate">{entry.name}</span>
          {bringer ? <span className="block text-xs text-muted-foreground no-underline">{bringer}</span> : null}
        </span>
        {entry.quantity > 1 ? (
          <span className="shrink-0 text-sm font-semibold text-muted-foreground tabular-nums" aria-label={`${entry.quantity} of them`}>
            ×{entry.quantity}
          </span>
        ) : null}
        <PencilIcon className="size-4 shrink-0 text-muted-foreground/60" aria-hidden />
        <span className="sr-only">Change</span>
      </button>
    </li>
  );
}

function AddForm({
  tripId,
  together,
  onAdd,
}: {
  tripId: string;
  together: boolean;
  onAdd: (entry: PackingEntry, shared: boolean) => void;
}) {
  const ids = useIds();
  const [name, setName] = useState("");
  const [shared, setShared] = useState(false);
  const [, startTransition] = useTransition();
  const input = useRef<HTMLInputElement>(null);

  function submit(e: FormEvent) {
    e.preventDefault();
    const value = name.trim();
    if (!value) return;
    // "Socks x3" or "3 socks": take the number as the quantity
    const m = value.match(/^(\d{1,2})\s+(.+)$/) ?? value.match(/^(.+?)\s*[x×]\s*(\d{1,2})$/i);
    const [title, quantity] = m ? (/^\d/.test(m[1]) ? [m[2], Number(m[1])] : [m[1], Number(m[2])]) : [value, 1];
    const entry: PackingEntry = {
      id: `new-${Date.now()}`,
      name: title,
      category: guessPackingCategory(title),
      quantity: Math.max(1, quantity),
      packed: false,
      bringerId: null,
    };
    setName("");
    // Back to your own list each time, so nothing personal lands on the group's list by accident
    setShared(false);
    input.current?.focus();
    startTransition(async () => {
      onAdd(entry, shared);
      try {
        const r = await addPackingItem(tripId, { name: entry.name, quantity: entry.quantity, shared });
        if (!r.ok) {
          toast.error(r.message);
          setName(value);
        }
      } catch {
        toast.error("Couldn't add that. Check your connection and try again.");
        setName(value);
      }
    });
  }

  return (
    <form onSubmit={submit} className="space-y-2" aria-label="Add to packing list">
      <div className="flex gap-2">
        <Label htmlFor={ids("packing-new")} className="sr-only">
          Add something to pack
        </Label>
        <Input
          ref={input}
          id={ids("packing-new")}
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={80}
          placeholder="Add something, e.g. 3 t-shirts"
          autoComplete="off"
          enterKeyHint="done"
          className="h-12 flex-1 rounded-xl text-base md:text-sm"
        />
        <Button type="submit" size="lg" className="h-12 px-4" disabled={!name.trim()}>
          <PlusIcon aria-hidden /> Add
        </Button>
      </div>
      {together ? (
        <button
          type="button"
          aria-pressed={shared}
          onClick={() => setShared((s) => !s)}
          className={cn(
            "inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
            shared ? "border-primary bg-primary text-primary-foreground" : "bg-background text-muted-foreground hover:bg-accent",
          )}
        >
          <UsersIcon className="size-4" aria-hidden /> For the group
        </button>
      ) : null}
    </form>
  );
}

function EditSheet({
  state,
  people,
  viewerId,
  onClose,
  onDelete,
}: {
  state: { entry: PackingEntry; shared: boolean } | null;
  people: Person[];
  viewerId: string;
  onClose: () => void;
  onDelete: (entry: PackingEntry) => void;
}) {
  return (
    <ResponsiveSheet open={state !== null} onOpenChange={(o) => !o && onClose()} title="Change packing item">
      {state ? <EditForm key={state.entry.id} {...state} people={people} viewerId={viewerId} onDone={onClose} onDelete={onDelete} /> : null}
    </ResponsiveSheet>
  );
}

function EditForm({
  entry,
  shared,
  people,
  viewerId,
  onDone,
  onDelete,
}: {
  entry: PackingEntry;
  shared: boolean;
  people: Person[];
  viewerId: string;
  onDone: () => void;
  onDelete: (entry: PackingEntry) => void;
}) {
  const ids = useIds();
  const [category, setCategory] = useState<PackingCategory>(entry.category);
  const [bringer, setBringer] = useState(entry.bringerId ?? NOBODY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, startTransition] = useTransition();

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    startTransition(async () => {
      const r = await updatePackingItem(entry.id, {
        name: String(form.get("name") ?? ""),
        quantity: String(form.get("quantity") ?? "1"),
        category,
        bringerId: shared && bringer !== NOBODY ? bringer : null,
      });
      if (r.ok) {
        onDone();
      } else {
        setErrors(r.errors ?? {});
        if (!r.errors) toast.error(r.message);
      }
    });
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <Field id="packing-name" name="name" label="What" defaultValue={entry.name} maxLength={80} error={errors.name} />
      <div className="grid grid-cols-[7rem_1fr] gap-3">
        <Field id="packing-quantity" name="quantity" type="number" inputMode="numeric" min={1} max={99} label="How many" defaultValue={String(entry.quantity)} error={errors.quantity} />
        <div className="space-y-2">
          <Label htmlFor={ids("packing-category")}>Kind</Label>
          <Select value={category} onValueChange={(v) => setCategory(v as PackingCategory)}>
            <SelectTrigger id={ids("packing-category")} className="w-full text-base data-[size=default]:h-12 md:text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PACKING_CATEGORIES.map((c) => (
                <SelectItem key={c} value={c} className="min-h-11">
                  {PACKING_CATEGORY_LABEL[c]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      {shared ? (
        <div className="space-y-2">
          <Label htmlFor={ids("packing-bringer")}>Who&apos;s bringing it</Label>
          <Select value={bringer} onValueChange={setBringer}>
            <SelectTrigger id={ids("packing-bringer")} className="w-full text-base data-[size=default]:h-12 md:text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NOBODY} className="min-h-11">
                Nobody yet
              </SelectItem>
              {people.map((p) => (
                <SelectItem key={p.id} value={p.id} className="min-h-11">
                  {p.id === viewerId ? "Me" : p.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.bringerId ? <p className="text-sm text-destructive">{errors.bringerId}</p> : null}
        </div>
      ) : null}
      <SubmitButton pending={pending}>Save</SubmitButton>
      <Button type="button" variant="ghost" className="h-11 w-full text-destructive hover:text-destructive" onClick={() => onDelete(entry)}>
        Remove from the list
      </Button>
    </form>
  );
}
