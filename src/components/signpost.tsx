import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";

type Board = {
  /** Trip title */
  title: string;
  /** How long the trip is */
  length: string;
  /** Where the board leads; without it, it's only decoration */
  href?: string;
};

/** Shown where the boards are only decoration, or there are no trips to point at. */
const BOARDS: Board[] = [
  { title: "Three weeks in Thailand, Laos & Vietnam", length: "22 days" },
  { title: "Two weeks by train: Amsterdam to Budapest", length: "14 days" },
  { title: "Tour du Mont Blanc: 8 stages, 3 countries", length: "11 days" },
];

/**
 * A yellow trail signpost whose boards are trips. Boards alternate right and
 * left, and swing into place once when the page loads (skipped with reduced
 * motion). Boards with an `href` are links to those trips; without, the
 * signpost is hidden from screen readers.
 */
export function Signpost({ boards, className }: { boards?: Board[]; className?: string }) {
  return (
    <div className={cn("relative mx-auto w-full max-w-lg pt-4 pb-16", className)} aria-hidden={boards ? undefined : true}>
      {/* the pole */}
      <div className="absolute top-0 bottom-0 left-1/2 w-3 -translate-x-1/2 rounded-t-sm bg-[#1c3a32] dark:bg-[#cfdad5]" />
      <ul className="relative space-y-3" aria-label={boards ? "Trips to explore" : undefined}>
        {(boards ?? BOARDS).map((b, i) => {
          const right = i % 2 === 0;
          return (
            <li
              key={b.title}
              // Each board is fixed to the post at its flat end, like a real
              // fingerpost: right-pointing boards start at the post, left-pointing ones end there.
              className={cn("signpost-board w-[calc(50%+0.375rem)]", right ? "ml-[calc(50%-0.375rem)]" : "ml-0")}
              style={
                {
                  animationDelay: `${150 + i * 110}ms`,
                  "--swing-origin": right ? "left center" : "right center",
                  "--swing-from": right ? "-7deg" : "7deg",
                  "--swing-x": right ? "-10px" : "10px",
                } as CSSProperties
              }
            >
              <BoardFace
                href={b.href}
                className={cn(
                  "flex min-h-16 flex-col justify-center gap-0.5 bg-trail py-2.5 text-trail-foreground md:min-h-[4.5rem]",
                  right ? "signpost pr-7 pl-4" : "signpost-left pr-4 pl-7 text-right",
                )}
              >
                <span className="line-clamp-5 text-sm leading-tight font-extrabold text-balance sm:text-[0.9375rem] md:text-base lg:text-lg">
                  {b.title}
                </span>
                <span className="text-xs leading-tight font-semibold sm:text-sm">{b.length}</span>
              </BoardFace>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function BoardFace({ href, className, children }: { href?: string; className: string; children: ReactNode }) {
  if (!href) return <div className={className}>{children}</div>;
  return (
    <Link
      href={href}
      // The board's arrow shape would cut off an outline around it, so focus underlines the title instead
      className={cn(
        className,
        "underline-offset-2 outline-none hover:[&>span:first-child]:underline focus-visible:[&>span:first-child]:underline focus-visible:[&>span:first-child]:decoration-[3px]",
      )}
    >
      {children}
    </Link>
  );
}
