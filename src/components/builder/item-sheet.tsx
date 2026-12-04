"use client";

import { useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";
import { LockIcon, PlusIcon, Trash2Icon, XIcon } from "lucide-react";
import { Field, FormError, SubmitButton } from "@/components/auth/form-bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectSeparator, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { CATEGORY_META, GROUP_META, ITEM_CATEGORIES, itemGroup, LINK_KIND_META, LINK_KINDS } from "@/lib/item-categories";
import {
  defaultStatusFor,
  isPurchaseCategory,
  PAYMENT_META,
  PAYMENT_STATUSES,
  STATUS_META,
  statusesFor,
  type PaymentStatus,
} from "@/lib/status";
import { MAX_LINKS } from "@/lib/validation/item";
import { CURRENCIES } from "@/lib/currencies";
import { cn } from "@/lib/utils";
import type { ItemCategory, ItemStatus, LinkKind } from "@/generated/prisma/enums";
import { ImagePicker } from "@/components/image-picker";
import { DocumentsField } from "@/components/builder/documents-field";
import { useTripPeople } from "@/components/trip/trip-people-store";
import { ItemComments } from "@/components/builder/item-comments";
import { deleteItem, saveItem } from "@/server/actions/builder";
import type { BuilderItem, BuilderStop } from "@/server/trips";
import type { BookingDraft } from "@/lib/booking-email";
import { ResponsiveSheet } from "./responsive-sheet";
import { useIds } from "@/lib/use-ids";

export type ItemSheetState =
  | {
      mode: "add";
      stopId: string | null;
      defaultDate: string;
      category?: ItemCategory;
      /** Starting values, e.g. a booking found in a confirmation email */
      draft?: BookingDraft;
    }
  | { mode: "edit"; item: BuilderItem }
  | null;

export function ItemSheet({
  tripId,
  currency,
  stops,
  state,
  onClose,
  onSaved,
}: {
  tripId: string;
  currency: string;
  stops: Pick<BuilderStop, "id" | "name">[];
  state: ItemSheetState;
  onClose: () => void;
  /** Called after a successful save (before closing) */
  onSaved?: () => void;
}) {
  // Trips planned together: comments under an existing booking's form
  const group = useTripPeople(tripId);
  const together = Boolean(group && group.people.length > 1);
  return (
    <ResponsiveSheet
      open={state !== null}
      onOpenChange={(o) => !o && onClose()}
      title={state?.mode === "edit" ? "Edit" : "Add to your trip"}
    >
      {state ? (
        <ItemForm
          key={state.mode === "edit" ? state.item.id : `add-${state.stopId}-${state.draft?.title ?? ""}-${state.draft?.startDate ?? ""}`}
          tripId={tripId}
          currency={currency}
          stops={stops}
          state={state}
          onDone={onClose}
          onSaved={onSaved}
        />
      ) : null}
      {/* Outside the form, so posting a comment doesn't save the booking */}
      {state?.mode === "edit" && together && group ? <ItemComments key={state.item.id} itemId={state.item.id} viewerId={group.viewerId} /> : null}
    </ResponsiveSheet>
  );
}

const WHOLE_TRIP = "__whole_trip";

type LinkRow = { key: string; kind: LinkKind; label: string; url: string };

const dateOf = (iso: string | null) => (iso ? iso.slice(0, 10) : "");
const timeOf = (iso: string | null) => {
  if (!iso) return "";
  const t = iso.slice(11, 16);
  return t === "00:00" ? "" : t;
};

function ItemForm({
  tripId,
  currency,
  stops,
  state,
  onDone,
  onSaved,
}: {
  tripId: string;
  currency: string;
  stops: Pick<BuilderStop, "id" | "name">[];
  state: NonNullable<ItemSheetState>;
  onDone: () => void;
  onSaved?: () => void;
}) {
  const ids = useIds();
  const item = state.mode === "edit" ? state.item : null;
  const draft = state.mode === "add" ? state.draft : undefined;
  const [category, setCategory] = useState<ItemCategory>(
    item?.category ?? draft?.category ?? (state.mode === "add" ? state.category : undefined) ?? "ACTIVITY",
  );
  const [status, setStatus] = useState<ItemStatus | null>(item ? item.status : draft ? draft.status : defaultStatusFor(category));
  const [payment, setPayment] = useState<PaymentStatus | null>(item?.payment ?? (draft?.payment || null));
  const purchase = isPurchaseCategory(category);
  /** Switching between a booking and gear/other changes which statuses make sense */
  function pickCategory(c: ItemCategory) {
    setCategory(c);
    if (isPurchaseCategory(c) !== purchase) setStatus(defaultStatusFor(c));
  }
  // Which stop it belongs to; WHOLE_TRIP = not tied to a stop.
  const [stopId, setStopId] = useState<string>(
    (item ? item.stopId : state.mode === "add" ? state.stopId : null) ?? WHOLE_TRIP,
  );
  // Free = a price of 0. An empty price means "not priced yet", which the budget treats differently.
  const [free, setFree] = useState(item ? item.cost === 0 : draft?.cost === "0");
  // The price's currency; defaults to the trip's.
  const [priceCurrency, setPriceCurrency] = useState(item?.currency ?? (draft?.currency || currency));
  const [imageUrl, setImageUrl] = useState(item?.imageUrl ?? "");
  // Splitting costs, on trips planned together: who paid, and who shares it (empty = everyone)
  const group = useTripPeople(tripId);
  const splitting = Boolean(group && group.people.length > 1);
  const [paidById, setPaidById] = useState(item?.paidById ?? "");
  const [splitWith, setSplitWith] = useState<string[]>(item?.splitWith ?? []);
  const [links, setLinks] = useState<LinkRow[]>(
    item?.links.map((l) => ({ key: l.id, kind: l.kind, label: l.label ?? "", url: l.url })) ?? [],
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [deleting, startDelete] = useTransition();

  const meta = CATEGORY_META[category];
  // Activities and food only ask for an end time when you want one.
  const [addEnd, setAddEnd] = useState(Boolean(item?.endAt || draft?.endDate));
  const showEnd = meta.fields.end === true || (meta.fields.end === "optional" && addEnd);
  const defaultDate = state.mode === "add" ? state.defaultDate : "";

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const get = (k: string) => String(fd.get(k) ?? "");
    const everyone = group?.people.map((p) => p.id) ?? [];
    const input = {
      stopId: stopId === WHOLE_TRIP ? null : stopId,
      category,
      title: get("title"),
      provider: get("provider"),
      startDate: get("startDate"),
      startTime: get("startTime"),
      endDate: showEnd ? get("endDate") : "",
      endTime: showEnd ? get("endTime") : "",
      fromPlace: meta.fields.route ? get("fromPlace") : "",
      toPlace: meta.fields.route ? get("toPlace") : "",
      cost: free ? "0" : get("cost"),
      currency: free || priceCurrency === currency ? "" : priceCurrency,
      status: status ?? ("" as const),
      payment: purchase ? ("" as const) : (payment ?? ("" as const)),
      address: category === "GEAR" ? "" : get("address"),
      imageUrl,
      // Kept as they were when the form doesn't show them (solo trips)
      paidById: splitting ? paidById : (item?.paidById ?? ""),
      splitWith: splitting ? (splitWith.length === everyone.length ? [] : splitWith) : (item?.splitWith ?? []),
      confirmationCode: get("confirmationCode"),
      notes: get("notes"),
      privateNotes: get("privateNotes"),
      links: links
        .filter((l) => l.url.trim())
        .map((l) => ({ kind: l.kind, label: l.label, url: l.url.trim() })),
    };
    startTransition(async () => {
      const result = await saveItem(tripId, item?.id ?? null, input);
      if (result.ok) {
        toast.success(item ? "Saved" : "Added");
        onSaved?.();
        onDone();
      } else {
        setErrors(result.errors ?? {});
        setFormError(result.message ?? (result.errors ? "Check the highlighted fields" : "Couldn't save"));
      }
    });
  }

  function onDelete() {
    if (!item || !window.confirm(`Delete “${item.title}”?`)) return;
    startDelete(async () => {
      const result = await deleteItem(item.id);
      if (result.ok) {
        toast.success("Deleted");
        onDone();
      } else setFormError("Couldn't delete");
    });
  }

  const updateLink = (key: string, patch: Partial<LinkRow>) =>
    setLinks((rows) => rows.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      {/* Category chips */}
      {/* min-w-0: a fieldset otherwise grows to fit its contents and pushes the form sideways */}
      <fieldset className="min-w-0">
        <legend className="sr-only">What is it?</legend>
        {/* All 7 types visible at once: a 4-column grid of tiles, no sideways scrolling */}
        <div className="grid grid-cols-4 gap-2">
          {ITEM_CATEGORIES.map((c) => {
            const m = CATEGORY_META[c];
            const Icon = m.icon;
            const active = c === category;
            return (
              <label
                key={c}
                className={cn(
                  "flex min-h-16 min-w-0 cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border px-1 py-2 text-center text-xs leading-tight font-medium transition-colors has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
                  active ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-accent",
                )}
              >
                <input type="radio" name="category" value={c} checked={active} onChange={() => pickCategory(c)} className="sr-only" />
                <Icon className={cn("size-4", !active && GROUP_META[itemGroup(c)].text)} aria-hidden />
                {m.label}
              </label>
            );
          })}
        </div>
      </fieldset>

      {meta.fields.route ? (
        <div className="grid grid-cols-2 gap-3">
          <Field id="fromPlace" name="fromPlace" label="From" defaultValue={item?.fromPlace ?? draft?.fromPlace ?? ""} error={errors.fromPlace} placeholder="Bangkok (BKK)" />
          <Field id="toPlace" name="toPlace" label="To" defaultValue={item?.toPlace ?? draft?.toPlace ?? ""} error={errors.toPlace} placeholder="Chiang Mai" />
        </div>
      ) : null}

      <Field
        id="title"
        name="title"
        label={meta.labels.title}
        placeholder={meta.labels.titlePlaceholder}
        defaultValue={item?.title ?? draft?.title ?? ""}
        error={errors.title}
        autoFocus={!item && !meta.fields.route}
      />

      <div className="grid grid-cols-[1fr_auto] gap-3">
        <Field id="startDate" name="startDate" type="date" label={meta.labels.start} defaultValue={item ? dateOf(item.startAt) : draft?.startDate || defaultDate} error={errors.startDate} />
        <Field id="startTime" name="startTime" type="time" label="Time" defaultValue={item ? (item.allDay ? "" : timeOf(item.startAt)) : (draft?.startTime ?? "")} error={errors.startTime} className="w-32" />
      </div>
      {showEnd ? (
        <div className="space-y-1.5">
          <div className="grid grid-cols-[1fr_auto] gap-3">
            <Field id="endDate" name="endDate" type="date" label={meta.labels.end} defaultValue={item ? dateOf(item.endAt) : (draft?.endDate ?? "")} error={errors.endDate} />
            <Field id="endTime" name="endTime" type="time" label="Time" defaultValue={item ? timeOf(item.endAt) : (draft?.endTime ?? "")} error={errors.endTime} className="w-32" />
          </div>
          {meta.fields.end === "optional" ? (
            <button
              type="button"
              onClick={() => setAddEnd(false)}
              className="text-sm font-semibold text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              Remove end time
            </button>
          ) : null}
        </div>
      ) : meta.fields.end === "optional" ? (
        <Button type="button" variant="ghost" className="-mt-2 h-10 justify-start rounded-xl px-2 font-semibold text-muted-foreground" onClick={() => setAddEnd(true)}>
          <PlusIcon aria-hidden /> Add end time
        </Button>
      ) : null}
      <p className="-mt-3 text-xs text-muted-foreground">Times are local to where it happens. Leave the time empty for an all-day item.</p>

      {/* Status: booked / to book / no booking needed, or for gear and other bought / to buy / already have */}
      <fieldset className="min-w-0 space-y-2">
        <legend className="text-sm font-medium">{purchase ? "Status (optional)" : "Booking"}</legend>
        <div className="flex flex-wrap gap-2">
          {statusesFor(category).map((s) => (
            <ChoiceChip
              key={s}
              label={STATUS_META[s].label}
              emoji={STATUS_META[s].emoji}
              activeClass={STATUS_META[s].badge}
              active={s === status}
              // Gear status is optional: tap the chosen one again to clear it
              onClick={() => setStatus(purchase && s === status ? null : s)}
            />
          ))}
        </div>
        {errors.status ? <p className="text-sm text-destructive">{errors.status}</p> : null}
      </fieldset>

      {purchase ? null : (
        <fieldset className="min-w-0 space-y-2">
          <legend className="text-sm font-medium">Payment (optional)</legend>
          <div className="flex flex-wrap gap-2">
            {PAYMENT_STATUSES.map((p) => (
              <ChoiceChip
                key={p}
                label={PAYMENT_META[p].label}
                emoji={PAYMENT_META[p].emoji}
                activeClass={PAYMENT_META[p].badge}
                active={p === payment}
                onClick={() => setPayment(p === payment ? null : p)}
              />
            ))}
          </div>
        </fieldset>
      )}

      <div className="space-y-2">
        <div className="grid grid-cols-[1fr_auto] items-end gap-3">
          <Field
            key={free ? "free" : "paid"}
            id="cost"
            name="cost"
            inputMode="decimal"
            label="Cost"
            placeholder={free ? "Free" : "0"}
            disabled={free}
            defaultValue={free ? "" : (item?.cost ?? draft?.cost ?? "")}
            error={free ? undefined : errors.cost}
          />
          <div className="space-y-2">
            <Label htmlFor={ids("priceCurrency")} className="sr-only">
              Currency
            </Label>
            <Select value={priceCurrency} onValueChange={setPriceCurrency} disabled={free}>
              <SelectTrigger id={ids("priceCurrency")} aria-label="Currency" className="w-28 rounded-lg text-base font-semibold data-[size=default]:h-12 md:text-sm">
                {/* Just the code here; the list shows the full names */}
                <SelectValue>{priceCurrency}</SelectValue>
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
          </div>
        </div>
        {errors.currency ? <p className="text-sm text-destructive">{errors.currency}</p> : null}
        <label
          className={cn(
            "inline-flex min-h-11 cursor-pointer items-center gap-2.5 rounded-full border px-4 text-sm font-medium transition-colors has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
            free
              ? "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-300"
              : "bg-card hover:bg-accent",
          )}
        >
          <input
            type="checkbox"
            checked={free}
            onChange={(e) => setFree(e.target.checked)}
            className="size-4 accent-emerald-600"
          />
          It&apos;s free
        </label>
        <p className="text-xs text-muted-foreground">
          {free ? "Counts as free in the budget." : "Total for everyone travelling, not per person. Leave it empty if you don't know yet."}
        </p>
        {priceCurrency !== currency && !free ? (
          <p className="text-xs text-muted-foreground">
            Shown in {priceCurrency}, and converted to {currency} for the budget at today&apos;s rate.
          </p>
        ) : null}
      </div>

      {splitting && group && !free ? (
        <WhoPaid
          people={group.people}
          viewerId={group.viewerId}
          paidById={paidById}
          onPaidBy={setPaidById}
          splitWith={splitWith}
          onSplitWith={setSplitWith}
          error={errors.paidById ?? errors.splitWith}
        />
      ) : null}

      <Field id="provider" name="provider" label={meta.labels.provider} defaultValue={item?.provider ?? draft?.provider ?? ""} error={errors.provider} />

      {category === "GEAR" ? null : (
        <div className="space-y-1.5">
          <Field
            id="address"
            name="address"
            label={meta.fields.route ? "Pick-up address (optional)" : "Address (optional)"}
            placeholder={meta.fields.route ? "e.g. Arcade Bus Station, Chiang Mai" : "e.g. 4 Decho Rd, Bangkok"}
            defaultValue={item?.address ?? draft?.address ?? ""}
            error={errors.address}
          />
          <p className="text-xs text-muted-foreground">Adds Google Maps and Apple Maps buttons to it.</p>
        </div>
      )}

      <ImagePicker value={imageUrl} onChange={setImageUrl} label="Photo (optional)" error={errors.imageUrl} />

      <DocumentsField itemId={item?.id ?? null} documents={item?.documents ?? []} />

      {/* Links */}
      <fieldset className="min-w-0 space-y-2">
        <legend className="text-sm font-medium">Links</legend>
        {links.map((l) => (
          <div key={l.key} className="space-y-2 rounded-xl border p-3">
            <div className="flex gap-2">
              <Select value={l.kind} onValueChange={(v) => updateLink(l.key, { kind: v as LinkKind })}>
                <SelectTrigger aria-label="Link type" className="w-36 shrink-0 rounded-lg data-[size=default]:h-11">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {LINK_KINDS.map((k) => (
                    <SelectItem key={k} value={k} className="min-h-10">
                      {LINK_KIND_META[k].label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input
                aria-label="Button text (optional)"
                placeholder="Button text (optional)"
                value={l.label}
                onChange={(e) => updateLink(l.key, { label: e.target.value })}
                className="h-11"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-11 shrink-0"
                aria-label="Remove link"
                onClick={() => setLinks((rows) => rows.filter((r) => r.key !== l.key))}
              >
                <XIcon aria-hidden />
              </Button>
            </div>
            <Input
              aria-label="Link address"
              type="url"
              inputMode="url"
              placeholder="https://…"
              value={l.url}
              onChange={(e) => updateLink(l.key, { url: e.target.value })}
              className="h-11"
            />
            {LINK_KIND_META[l.kind].hint ? (
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <LockIcon className="size-3" aria-hidden /> {LINK_KIND_META[l.kind].hint}
              </p>
            ) : null}
          </div>
        ))}
        {errors.links ? <p className="text-sm text-destructive">{errors.links}</p> : null}
        {links.length < MAX_LINKS ? (
          <Button
            type="button"
            variant="outline"
            className="h-11 w-full"
            onClick={() =>
              setLinks((rows) => [
                ...rows,
                { key: crypto.randomUUID(), kind: rows.length === 0 ? "BOOKING" : "OTHER", label: "", url: "" },
              ])
            }
          >
            <PlusIcon aria-hidden /> Add a link
          </Button>
        ) : null}
      </fieldset>

      <div className="space-y-2">
        <Label htmlFor={ids("notes")}>Notes</Label>
        <Textarea id={ids("notes")} name="notes" rows={3} defaultValue={item?.notes ?? draft?.notes ?? ""} placeholder="Tips, what to bring, how to get there…" className="text-base md:text-sm" />
        {errors.notes ? <p className="text-sm text-destructive">{errors.notes}</p> : null}
      </div>

      {/* Personal details */}
      <div className="space-y-4 rounded-2xl border border-dashed p-4">
        <p className="flex items-center gap-2 text-sm font-medium">
          <LockIcon className="size-4 text-muted-foreground" aria-hidden /> Private to your group
        </p>
        <p className="-mt-2 text-xs text-muted-foreground">
          Only you and the people planning this trip see these. Never shown on shared trips or copied.
        </p>
        <Field id="confirmationCode" name="confirmationCode" label="Confirmation number" defaultValue={item?.confirmationCode ?? draft?.confirmationCode ?? ""} error={errors.confirmationCode} autoComplete="off" />
        <div className="space-y-2">
          <Label htmlFor={ids("privateNotes")}>Private notes</Label>
          <Textarea id={ids("privateNotes")} name="privateNotes" rows={2} defaultValue={item?.privateNotes ?? ""} placeholder="Seat numbers, door codes…" className="text-base md:text-sm" />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor={ids("stopId")}>Part of</Label>
        <Select value={stopId} onValueChange={setStopId}>
          <SelectTrigger id={ids("stopId")} className="w-full rounded-lg text-base data-[size=default]:h-12 md:text-sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {stops.map((s, i) => (
              <SelectItem key={s.id} value={s.id} className="min-h-11">
                <span className="grid size-6 shrink-0 place-items-center rounded-full border-2 border-foreground bg-trail text-xs font-black text-trail-foreground">
                  {i + 1}
                </span>
                {s.name}
              </SelectItem>
            ))}
            {stops.length ? <SelectSeparator /> : null}
            <SelectItem value={WHOLE_TRIP} className="min-h-11">
              Whole trip (not tied to a stop)
            </SelectItem>
          </SelectContent>
        </Select>
        {errors.stopId ? <p className="text-sm text-destructive">{errors.stopId}</p> : null}
      </div>

      <FormError message={formError} />
      <div className="sticky bottom-0 -mx-4 flex flex-col gap-2 border-t bg-popover/95 px-4 py-3 backdrop-blur">
        <SubmitButton pending={pending}>{item ? "Save" : "Add"}</SubmitButton>
        {item ? (
          <Button type="button" variant="ghost" className="h-11 text-destructive hover:text-destructive" onClick={onDelete} disabled={deleting}>
            <Trash2Icon aria-hidden /> Delete
          </Button>
        ) : null}
      </div>
    </form>
  );
}

/** A toggle chip for a status: pressed when chosen. */
function ChoiceChip({
  label,
  emoji,
  active,
  activeClass,
  onClick,
}: {
  label: string;
  emoji: string;
  active: boolean;
  activeClass: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "flex min-h-11 flex-auto items-center justify-center gap-1.5 rounded-xl border px-3 text-sm leading-tight font-medium whitespace-nowrap transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
        active ? cn(activeClass, "font-semibold") : "bg-card text-muted-foreground hover:bg-accent",
      )}
    >
      <span aria-hidden>{emoji}</span>
      {label}
    </button>
  );
}

/**
 * "Who paid" and "Split between", on trips planned together. Everyone shares
 * a cost unless some people are switched off.
 */
function WhoPaid({
  people,
  viewerId,
  paidById,
  onPaidBy,
  splitWith,
  onSplitWith,
  error,
}: {
  people: { id: string; name: string }[];
  viewerId: string;
  paidById: string;
  onPaidBy: (id: string) => void;
  splitWith: string[];
  onSplitWith: (ids: string[]) => void;
  error?: string;
}) {
  const ids = useIds();
  const nameOf = (p: { id: string; name: string }) => (p.id === viewerId ? "You" : p.name);
  // Empty means everyone; only people still on the trip count
  const sharing = splitWith.filter((id) => people.some((p) => p.id === id));
  const on = (id: string) => sharing.length === 0 || sharing.includes(id);
  function toggle(id: string) {
    const current = sharing.length ? sharing : people.map((p) => p.id);
    const next = current.includes(id) ? current.filter((x) => x !== id) : [...current, id];
    if (next.length === 0) return; // someone has to share it
    onSplitWith(next.length === people.length ? [] : next);
  }
  return (
    <fieldset className="min-w-0 space-y-3 rounded-2xl border bg-card p-3">
      <legend className="px-1 text-sm font-medium">Splitting the cost</legend>
      <div className="space-y-2">
        <Label htmlFor={ids("paidById")}>Who paid</Label>
        <Select value={paidById || NOBODY} onValueChange={(v) => onPaidBy(v === NOBODY ? "" : v)}>
          <SelectTrigger id={ids("paidById")} className="w-full text-base data-[size=default]:h-12 md:text-sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={NOBODY} className="min-h-11">
              Not paid yet / not saying
            </SelectItem>
            {people.map((p) => (
              <SelectItem key={p.id} value={p.id} className="min-h-11">
                {nameOf(p)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <p className="text-sm font-medium" id={ids("split-with-label")}>
          Split between
        </p>
        <div className="flex flex-wrap gap-2" role="group" aria-labelledby={ids("split-with-label")}>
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
        <p className="text-xs text-muted-foreground">
          {sharing.length === 0 ? "Shared equally by everyone on the trip." : `Shared equally by ${sharing.length} of ${people.length}.`} The
          Budget tab works out who owes whom.
        </p>
      </div>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </fieldset>
  );
}

const NOBODY = "__nobody__";
