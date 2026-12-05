import Link from "next/link";
import { SearchIcon } from "lucide-react";
import { partnerLabel, type PartnerLink } from "@/lib/partners";
import { cn } from "@/lib/utils";

/** A search on a partner site, marked as an ad (Tripster may earn a commission) */
export function PartnerChip({ link, className }: { link: PartnerLink; className?: string }) {
  return (
    <a
      href={link.href}
      target="_blank"
      rel="sponsored noopener noreferrer"
      className={cn(
        "inline-flex min-h-9 items-center gap-1.5 rounded-[1.125rem] border border-dashed bg-background px-3 py-1.5 text-left text-sm leading-tight font-medium hover:bg-accent",
        className,
      )}
    >
      <SearchIcon className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
      <span>{partnerLabel(link)}</span>
      <span className="shrink-0 rounded bg-muted px-1 text-[0.6875rem] font-bold text-muted-foreground" aria-hidden>
        Ad
      </span>
      <span className="sr-only">(ad: partner link, opens in a new tab)</span>
    </a>
  );
}

/** Says what the "Ad" links are, once per page */
export function PartnerNote({ className }: { className?: string }) {
  return (
    <p className={cn("text-sm text-muted-foreground", className)}>
      Links marked <span className="rounded bg-muted px-1 text-[0.6875rem] font-bold">Ad</span> go to partner sites. If you book through one,
      Tripster may earn a commission, at no cost to you.{" "}
      <Link href="/partners" className="font-medium text-foreground underline underline-offset-2">
        About partner links
      </Link>
    </p>
  );
}
