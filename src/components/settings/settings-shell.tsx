"use client";

import { usePathname } from "next/navigation";
import { SettingsList } from "@/components/settings/settings-list";
import { settingsGroups } from "@/components/settings/settings-links";
import type { SupportLink } from "@/lib/support";

/**
 * Profile is the list of settings. A setting's page has the list beside it on
 * wider screens, like a settings app; on a phone it fills the screen, with a
 * way back to the list.
 */
export function SettingsShell({
  support,
  feedback,
  children,
}: {
  support: SupportLink | null;
  feedback: boolean;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  if (pathname === "/profile") return <div className="mx-auto max-w-xl">{children}</div>;
  return (
    <div className="mx-auto max-w-xl md:grid md:max-w-none md:grid-cols-[14rem_minmax(0,1fr)] md:items-start md:gap-10 lg:grid-cols-[16rem_minmax(0,36rem)]">
      <nav aria-label="Settings" className="hidden md:sticky md:top-20 md:block">
        <SettingsList groups={settingsGroups(support, feedback)} variant="sidebar" activeHref={pathname} />
      </nav>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
