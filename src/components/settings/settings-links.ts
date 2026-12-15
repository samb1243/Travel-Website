import {
  BellIcon,
  DownloadIcon,
  FileTextIcon,
  HeartIcon,
  KeyRoundIcon,
  LockIcon,
  MessageSquareIcon,
  MonitorSmartphoneIcon,
  PaletteIcon,
  RulerIcon,
  ShieldIcon,
  SquareUserIcon,
  SunMoonIcon,
  TagIcon,
  WifiOffIcon,
  type LucideIcon,
} from "lucide-react";
import { APP_NAME } from "@/lib/brand";
import type { SupportLink } from "@/lib/support";

// Profile and settings, grouped the way people look for them. Each link opens
// its own page under /profile, apart from "Help and about", which goes to the
// public pages (and the tip site, in a new tab).

export type SettingsKey =
  | "details"
  | "sign-in"
  | "devices"
  | "emails"
  | "privacy"
  | "theme"
  | "colours"
  | "units"
  | "offline"
  | "data"
  | "feedback"
  | "support"
  | "partners"
  | "privacy-policy"
  | "terms";

export type SettingsLinkDef = {
  key: SettingsKey;
  href: string;
  label: string;
  icon: LucideIcon;
  /** Opens another site in a new tab; `via` names it for screen readers */
  external?: { via: string };
};

export type SettingsGroup = { title: string; links: SettingsLinkDef[] };

export function settingsGroups(support: SupportLink | null, feedback: boolean): SettingsGroup[] {
  return [
    {
      title: "Your account",
      links: [
        { key: "details", href: "/profile/details", label: "Edit profile", icon: SquareUserIcon },
        { key: "sign-in", href: "/profile/sign-in", label: "Email and password", icon: KeyRoundIcon },
        { key: "devices", href: "/profile/devices", label: "Signed-in devices", icon: MonitorSmartphoneIcon },
      ],
    },
    {
      title: "Notifications",
      links: [{ key: "emails", href: "/profile/emails", label: "Emails", icon: BellIcon }],
    },
    {
      title: "Privacy",
      links: [{ key: "privacy", href: "/profile/privacy", label: "Trip privacy", icon: LockIcon }],
    },
    {
      title: "Appearance",
      links: [
        { key: "theme", href: "/profile/theme", label: "Light or dark", icon: SunMoonIcon },
        { key: "colours", href: "/profile/colours", label: "Colours", icon: PaletteIcon },
        { key: "units", href: "/profile/units", label: "Time and units", icon: RulerIcon },
      ],
    },
    {
      title: "Your data",
      links: [
        { key: "offline", href: "/profile/offline", label: "Trips on this device", icon: WifiOffIcon },
        { key: "data", href: "/profile/data", label: "Download or delete", icon: DownloadIcon },
      ],
    },
    {
      title: "Help and about",
      links: [
        ...(feedback
          ? [{ key: "feedback" as const, href: "/feedback", label: "Feedback and bug reports", icon: MessageSquareIcon }]
          : []),
        ...(support
          ? [{ key: "support" as const, href: support.href, label: `Support ${APP_NAME}`, icon: HeartIcon, external: { via: support.via } }]
          : []),
        { key: "partners", href: "/partners", label: "Partner links", icon: TagIcon },
        { key: "privacy-policy", href: "/privacy", label: "Privacy policy", icon: ShieldIcon },
        { key: "terms", href: "/terms", label: "Terms of use", icon: FileTextIcon },
      ],
    },
  ];
}
