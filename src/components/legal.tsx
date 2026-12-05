import type { ReactNode } from "react";
import type { Operator } from "@/lib/legal";

/** Layout shared by the privacy policy, terms and partner links pages */
export function LegalPage({ title, updated, intro, children }: { title: string; updated?: string; intro?: ReactNode; children: ReactNode }) {
  return (
    <article className="mx-auto max-w-2xl space-y-8 pb-6">
      <header className="space-y-2">
        <h1 className="font-heading text-3xl font-extrabold tracking-tight">{title}</h1>
        {updated ? <p className="text-sm text-muted-foreground">Last updated {updated}</p> : null}
        {intro ? <div className="text-lg text-pretty text-muted-foreground">{intro}</div> : null}
      </header>
      {children}
    </article>
  );
}

export function LegalSection({ id, title, children }: { id?: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24 space-y-3 [&_li]:text-pretty [&_p]:text-pretty [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5">
      <h2 className="font-heading text-xl font-extrabold">{title}</h2>
      {children}
    </section>
  );
}

/** A value from the operator settings, or a visible placeholder until it's set */
export function OperatorValue({ value, setting }: { value: string | null; setting: string }) {
  if (value) return <>{value}</>;
  return (
    <mark className="rounded bg-amber-200 px-1 text-amber-950 dark:bg-amber-400/30 dark:text-amber-100">[not set yet: {setting}]</mark>
  );
}

export function ContactLine({ operator }: { operator: Operator }) {
  return (
    <>
      <OperatorValue value={operator.name} setting="LEGAL_NAME" /> (email{" "}
      {operator.email ? (
        <a href={`mailto:${operator.email}`} className="font-medium underline underline-offset-2">
          {operator.email}
        </a>
      ) : (
        <OperatorValue value={null} setting="LEGAL_EMAIL" />
      )}
      {operator.address ? `; post: ${operator.address}` : ""})
    </>
  );
}
