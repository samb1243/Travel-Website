import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Partner links",
  description: "How Tripster's partner links work, and what they never do.",
};

// What the "Ad" links on the Checklist are. Public, so it can be linked to
// from anywhere (and read before signing up).
export default function PartnersPage() {
  return (
    <article className="mx-auto max-w-xl space-y-6">
      <div className="space-y-2">
        <h1 className="font-heading text-3xl font-extrabold tracking-tight">Partner links</h1>
        <p className="text-lg text-muted-foreground">Tripster is free to use. Partner links are one way it pays for itself.</p>
      </div>

      <section className="space-y-2">
        <h2 className="font-heading text-xl font-extrabold">What they are</h2>
        <p>
          On things you still have to book, the Checklist can show a search on a partner site, such as &ldquo;Find stays on
          Booking.com&rdquo;, already filled in with the place and your dates. If you book through it, the partner may pay Tripster a
          commission. You pay the same price as going to the site yourself.
        </p>
        <p>
          Every partner link is marked <span className="rounded bg-muted px-1 text-xs font-bold">Ad</span>.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-heading text-xl font-extrabold">What they never do</h2>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            Only the place and dates go into the link. Never your name, email, notes, bookings or who you&apos;re travelling with.
          </li>
          <li>Links you add yourself are never changed. Partner links show only when you haven&apos;t added a booking link of your own.</li>
          <li>They disappear once something is booked.</li>
          <li>They never appear on trips you share, on Explore, or on family links.</li>
          <li>Partners don&apos;t pay to change what Tripster suggests or how trips are ranked.</li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="font-heading text-xl font-extrabold">Book wherever you like</h2>
        <p>
          You don&apos;t have to use them. Book anywhere, then add your own booking or confirmation link to the item, and the partner
          link goes away.
        </p>
      </section>
    </article>
  );
}
