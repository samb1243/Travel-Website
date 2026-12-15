import Link from "next/link";
import { SupportLink } from "@/components/support-link";
import { APP_NAME } from "@/lib/brand";
import { feedbackFormFrom } from "@/lib/feedback";
import { supportLinkFrom } from "@/lib/support";

const LINKS = [
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
  { href: "/partners", label: "Partner links" },
] as const;

/**
 * Legal links at the foot of every page. Bottom padding keeps it clear of the phone tab bar.
 * Also the credit ExchangeRate-API's free rates need on every page that uses them
 * (trip totals, budgets and spending convert currencies all over the site).
 */
export function SiteFooter() {
  const support = supportLinkFrom(process.env);
  return (
    <footer className="border-t print:hidden">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-5 gap-y-1 px-4 pt-4 pb-24 text-sm text-muted-foreground md:pb-6">
        <span>{APP_NAME}</span>
        <nav aria-label="Legal" className="contents">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="inline-flex min-h-11 items-center hover:text-foreground hover:underline">
              {l.label}
            </Link>
          ))}
        </nav>
        {feedbackFormFrom(process.env) ? (
          <Link href="/feedback" className="inline-flex min-h-11 items-center hover:text-foreground hover:underline">
            Feedback
          </Link>
        ) : null}
        <a
          href="https://www.exchangerate-api.com"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center hover:text-foreground hover:underline"
        >
          Rates By Exchange Rate API
        </a>
        {support ? (
          <SupportLink link={support} className="min-h-11 font-medium text-foreground hover:underline sm:ml-auto" />
        ) : null}
      </div>
    </footer>
  );
}
