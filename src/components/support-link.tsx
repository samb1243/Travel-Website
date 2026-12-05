import type { ComponentProps } from "react";
import { HeartIcon } from "lucide-react";
import { APP_NAME } from "@/lib/brand";
import type { SupportLink as Support } from "@/lib/support";
import { cn } from "@/lib/utils";

/** "Support Tripster": opens the tip page (Ko-fi, Stripe…) in a new tab */
export function SupportLink({ link, className, children, ...props }: { link: Support } & Omit<ComponentProps<"a">, "href">) {
  return (
    <a href={link.href} target="_blank" rel="noopener noreferrer" className={cn("inline-flex items-center gap-1.5", className)} {...props}>
      <HeartIcon className="size-4 shrink-0" aria-hidden />
      {children ?? `Support ${APP_NAME}`}
      <span className="sr-only"> (opens {link.via} in a new tab)</span>
    </a>
  );
}
