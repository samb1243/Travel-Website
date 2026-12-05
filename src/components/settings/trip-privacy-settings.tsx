"use client";

import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";
import { ChoiceList } from "@/components/settings/choice-list";
import { SettingSwitch } from "@/components/settings/setting-switch";
import { UserAvatar } from "@/components/user-avatar";
import type { Visibility } from "@/generated/prisma/enums";
import { ANONYMOUS_AUTHOR } from "@/lib/sharing";
import { VISIBILITY_META } from "@/lib/trip-types";
import { setDefaultVisibility, setShowNamePublicly } from "@/server/actions/settings";

const ORDER: Visibility[] = ["PRIVATE", "UNLISTED", "PUBLIC"];

const START_DESCRIPTIONS: Record<Visibility, string> = {
  PRIVATE: "Only you, and people you plan with, until you share it",
  UNLISTED: "Anyone with the link can view it from the start",
  PUBLIC: "Listed on Explore for anyone to see and copy as soon as you make it",
};

/** Settings → Trip privacy: how new trips start, and the name others see */
export function DefaultVisibilitySetting({ saved }: { saved: Visibility }) {
  const [value, setValue] = useOptimistic(saved);
  const [pending, start] = useTransition();

  function choose(next: Visibility) {
    start(async () => {
      setValue(next);
      const r = await setDefaultVisibility(next);
      if (r.ok) toast.success(`New trips start ${VISIBILITY_META[next].label.toLowerCase()}`);
      else toast.error(r.message);
    });
  }

  return (
    <ChoiceList
      legend="New trips start as"
      hint="You can change who sees each trip any time, with Share on the trip. Copies of other people's trips always start private."
      value={value}
      onChange={choose}
      disabled={pending}
      options={ORDER.map((v) => ({ value: v, label: VISIBILITY_META[v].label, icon: VISIBILITY_META[v].icon, description: START_DESCRIPTIONS[v] }))}
    />
  );
}

export function ShowNameSetting({ saved, name, image }: { saved: boolean; name: string; image: string | null }) {
  const [on, setOn] = useOptimistic(saved);
  const [, start] = useTransition();

  function change(next: boolean) {
    start(async () => {
      setOn(next);
      const r = await setShowNamePublicly(next);
      if (r.ok) toast.success(next ? "Your name shows on trips you share" : `Shown as “${ANONYMOUS_AUTHOR}”`);
      else toast.error(r.message);
    });
  }

  return (
    <div className="space-y-4">
      <SettingSwitch
        label="Show my name on shared trips"
        hint={`On public and unlisted trips, Explore, and copies people make. Off: your name and photo are hidden and you're “${ANONYMOUS_AUTHOR}”. People you plan a trip with always see your name.`}
        checked={on}
        onChange={change}
      />
      <div className="flex items-center gap-3 rounded-xl bg-muted px-3 py-2.5 text-sm">
        <span className="text-muted-foreground">Others see:</span>
        <UserAvatar name={on ? name : ANONYMOUS_AUTHOR} image={on ? image : null} className="size-7" />
        <span className="min-w-0 truncate font-semibold">by {on ? name : ANONYMOUS_AUTHOR}</span>
      </div>
    </div>
  );
}
