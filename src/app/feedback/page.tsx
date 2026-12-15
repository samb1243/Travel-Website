import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLinkIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { APP_NAME } from "@/lib/brand";
import { feedbackFormFrom } from "@/lib/feedback";
import { operatorFrom } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Feedback and bug reports",
  description: `Report a bug in ${APP_NAME}, or suggest something that would make it better.`,
};

const linkClass = "font-medium underline underline-offset-2";

// Public, so people who can't log in can report that too. The form itself is a
// Google Form (FEEDBACK_URL); until it's set, the page gives an email address.
export default function FeedbackPage() {
  const form = feedbackFormFrom(process.env);
  return (
    <article className="mx-auto max-w-xl space-y-6">
      <div className="space-y-2">
        <h1 className="font-heading text-3xl font-extrabold tracking-tight">Feedback and bug reports</h1>
        <p className="text-lg text-pretty text-muted-foreground">
          Something broken, confusing or missing? Tell us, and help make {APP_NAME} better.
        </p>
      </div>

      {form ? (
        <div className="space-y-2">
          <Button asChild size="lg" className="h-12 w-full rounded-xl px-7 text-base font-bold sm:w-auto">
            <a href={form} target="_blank" rel="noopener noreferrer">
              Open the feedback form
              <ExternalLinkIcon aria-hidden />
              <span className="sr-only"> (opens Google Forms in a new tab)</span>
            </a>
          </Button>
          <p className="text-sm text-muted-foreground">It&apos;s a Google Form and opens in a new tab.</p>
        </div>
      ) : (
        <NoFormYet email={operatorFrom(process.env).email} />
      )}

      <section className="space-y-2">
        <h2 className="font-heading text-xl font-extrabold">Reporting a bug</h2>
        <p>The more of this you can tell us, the easier it is to find and fix:</p>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>What you were doing, and on which page.</li>
          <li>What happened, and what you expected instead.</li>
          <li>Your device and browser, such as Safari on an iPhone.</li>
          <li>Whether it happens every time.</li>
          <li>The reference, if the error message shows one.</li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="font-heading text-xl font-extrabold">Suggesting an idea</h2>
        <p>Tell us what you were trying to plan and what got in the way. That helps even if you don&apos;t have a solution in mind.</p>
      </section>

      <section className="space-y-2">
        <h2 className="font-heading text-xl font-extrabold">What to leave out</h2>
        <p>
          Please don&apos;t include passwords, confirmation numbers, passport details or private trip links. For a question about your
          personal data, see{" "}
          <Link href="/privacy#your-rights" className={linkClass}>
            your choices and rights
          </Link>
          .
        </p>
      </section>
    </article>
  );
}

function NoFormYet({ email }: { email: string | null }) {
  return (
    <p className="rounded-2xl border bg-card p-5">
      The feedback form isn&apos;t open yet.{" "}
      {email ? (
        <>
          Until it is, email{" "}
          <a href={`mailto:${email}`} className={linkClass}>
            {email}
          </a>
          .
        </>
      ) : (
        "Please check back soon."
      )}
    </p>
  );
}
