import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronRightIcon, ExternalLinkIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import type { SettingsGroup, SettingsKey } from "@/components/settings/settings-links";

/**
 * The grouped settings list. "full" is the Profile page itself: big rows,
 * each with what it's set to now. "sidebar" sits beside a setting's page on
 * wider screens, with the open page marked.
 */
export function SettingsList({
  groups,
  variant,
  values,
  activeHref,
}: {
  groups: SettingsGroup[];
  variant: "full" | "sidebar";
  values?: Partial<Record<SettingsKey, ReactNode>>;
  activeHref?: string;
}) {
  const full = variant === "full";
  return (
    <div className={full ? "space-y-6" : "space-y-5"}>
      {groups.map((group) => (
        <section key={group.title} className={full ? "space-y-2" : "space-y-1"}>
          <h2 className={cn("px-1 font-semibold text-muted-foreground", full ? "text-sm" : "text-xs")}>{group.title}</h2>
          <ul className={cn(full && "divide-y overflow-hidden rounded-2xl border bg-card")}>
            {group.links.map((link) => {
              const active = activeHref === link.href;
              const Icon = link.icon;
              const rowClass = cn(
                "flex items-center gap-3 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset",
                full ? "min-h-14 px-4 py-2 hover:bg-accent" : "min-h-11 rounded-xl px-3 text-sm hover:bg-accent",
                active && "bg-accent font-semibold",
              );
              const inner = (
                <>
                  <Icon className={cn("size-5 shrink-0", active ? "text-foreground" : "text-muted-foreground")} aria-hidden />
                  <span className="min-w-0 flex-1">{link.label}</span>
                  {full && values?.[link.key] ? (
                    <span className="max-w-[45%] truncate text-right text-sm text-muted-foreground">{values[link.key]}</span>
                  ) : null}
                  {link.external ? (
                    <ExternalLinkIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                  ) : full ? (
                    <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                  ) : null}
                </>
              );
              return (
                <li key={link.key}>
                  {link.external ? (
                    <a href={link.href} target="_blank" rel="noopener noreferrer" className={rowClass}>
                      {inner}
                      <span className="sr-only"> (opens {link.external.via} in a new tab)</span>
                    </a>
                  ) : (
                    <Link href={link.href} className={rowClass} aria-current={active ? "page" : undefined}>
                      {inner}
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
