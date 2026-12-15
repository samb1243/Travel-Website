import { SettingsShell } from "@/components/settings/settings-shell";
import { feedbackFormFrom } from "@/lib/feedback";
import { supportLinkFrom } from "@/lib/support";

export default function ProfileLayout({ children }: LayoutProps<"/profile">) {
  return (
    <SettingsShell support={supportLinkFrom(process.env)} feedback={feedbackFormFrom(process.env) !== null}>
      {children}
    </SettingsShell>
  );
}
