import { SettingsShell } from "@/components/settings/settings-shell";
import { supportLinkFrom } from "@/lib/support";

export default function ProfileLayout({ children }: LayoutProps<"/profile">) {
  return <SettingsShell support={supportLinkFrom(process.env)}>{children}</SettingsShell>;
}
