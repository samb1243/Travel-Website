import Link from "next/link";
import { ChevronLeftIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** A setting's own page: a way back to Profile (on phones), its title and what it's for */
export function SettingsPage({ title, description, children }: { title: string; description?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Link
          href="/profile"
          className="-ml-2 inline-flex h-11 items-center gap-1 rounded-lg px-2 text-sm font-semibold text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 md:hidden"
        >
          <ChevronLeftIcon className="size-4" aria-hidden /> Profile
        </Link>
        <h1 className="font-heading text-3xl font-extrabold tracking-tight">{title}</h1>
        {description ? <p className="text-muted-foreground">{description}</p> : null}
      </div>
      {children}
    </div>
  );
}

/** One block of settings on a page */
export function SettingsCard({ id, title, children, className }: { id?: string; title?: string; children: React.ReactNode; className?: string }) {
  return (
    <section id={id} className={cn("scroll-mt-24 space-y-4 rounded-2xl border bg-card p-5 sm:p-6", className)}>
      {title ? <h2 className="font-heading text-lg font-extrabold">{title}</h2> : null}
      {children}
    </section>
  );
}
