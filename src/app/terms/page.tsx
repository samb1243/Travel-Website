import type { Metadata } from "next";
import Link from "next/link";
import { ContactLine, LegalPage, LegalSection } from "@/components/legal";
import { APP_NAME } from "@/lib/brand";
import { CREDITS, operatorFrom, optionalServicesFrom, TERMS_UPDATED } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Terms of use",
  description: `The rules for using ${APP_NAME}.`,
};

const linkClass = "font-medium underline underline-offset-2";

export default function TermsPage() {
  const operator = operatorFrom(process.env);
  const { tips } = optionalServicesFrom(process.env);
  return (
    <LegalPage
      title="Terms of use"
      updated={TERMS_UPDATED}
      intro={<p>The rules for using {APP_NAME}, in plain words. By creating an account you agree to them.</p>}
    >
      <LegalSection title="Who we are">
        <p>
          {APP_NAME} is run by <ContactLine operator={operator} />. How we handle your data is in the{" "}
          <Link href="/privacy" className={linkClass}>
            privacy policy
          </Link>
          .
        </p>
      </LegalSection>

      <LegalSection title="Your account">
        <ul>
          <li>You need to be 13 or older.</li>
          <li>Keep your password to yourself. You&apos;re responsible for what happens in your account.</li>
          <li>{APP_NAME} is free. If we ever add paid features, we&apos;ll tell you the price and terms before you pay for anything.</li>
          {tips && (
            <li>
              Tips (&ldquo;Support {APP_NAME}&rdquo;) are optional gifts towards running the site, one-off or monthly. They don&apos;t buy
              features or change how your account is treated, and are paid on the tip site, under its terms. You can cancel a monthly tip
              there at any time; deleting your {APP_NAME} account doesn&apos;t stop it.
            </li>
          )}
          <li>You can delete your account any time in Profile → Download or delete.</li>
        </ul>
      </LegalSection>

      <LegalSection title="Your trips and content">
        <ul>
          <li>What you add is yours. You let us store it and show it to the people you choose, so the site can work.</li>
          <li>
            When you make a trip public, anyone can see it and copy it into their own account (without your confirmation numbers, private
            notes, documents, spending or comments). Making it private again stops new copies, but copies already made stay with their owners.
          </li>
          <li>Only post photos and text you have the right to share.</li>
          <li>
            Don&apos;t use {APP_NAME} to break the law, harass people, spread malware or spam, or to overload, probe or get around the
            site&apos;s security. We may remove content or close accounts that do.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="Information on the site">
        <ul>
          <li>
            Weather, exchange rates, place search, ideas from other travellers and links to travel advice are there to help you plan. They
            can be out of date or wrong. Always check entry rules, visas and health requirements with official sources before you travel.
          </li>
          <li>
            Bookings are between you and the company you book with. {APP_NAME} doesn&apos;t sell travel. Partner links (marked Ad) go to
            other sites, whose own terms apply;{" "}
            <Link href="/partners" className={linkClass}>
              how partner links work
            </Link>
            .
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="Availability">
        <p>
          We work to keep {APP_NAME} running and your data safe, but we can&apos;t promise it will always be available or free of errors,
          and we don&apos;t offer an uptime guarantee. Keep your own copy of anything essential: save trips for offline use, keep your
          tickets, or download your data from Profile. We may change or stop features, and will give reasonable notice before closing the
          service.
        </p>
      </LegalSection>

      <LegalSection id="liability" title="Our responsibility to you">
        <ul>
          <li>
            Nothing in these terms limits our responsibility where the law doesn&apos;t allow it: for death or personal injury caused by
            our negligence, for fraud, or your rights as a consumer.
          </li>
          <li>
            Otherwise, we aren&apos;t responsible for losses we couldn&apos;t reasonably have foreseen, for business losses, or for
            losses caused by information from other sources, by bookings with other companies, or by events outside our control.
          </li>
          <li>
            Because {APP_NAME} is free, and as far as the law allows, our total responsibility to you for anything else is limited to
            £100.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="Ending">
        <p>
          You can stop using {APP_NAME} and delete your account whenever you like. We may suspend or close an account that seriously or
          repeatedly breaks these terms; where we can, we&apos;ll tell you why first and let you download your data.
        </p>
      </LegalSection>

      <LegalSection title="Changes and the law">
        <ul>
          <li>
            If we change these terms in a way that matters, we&apos;ll tell you on the site before they apply. If you don&apos;t agree,
            you can delete your account.
          </li>
          <li>
            These terms are governed by the law of {operator.law}. If you live elsewhere as a consumer, you keep the protections of where
            you live, and can bring a claim there.
          </li>
        </ul>
      </LegalSection>

      <LegalSection id="credits" title="Credits and open-source licences">
        <p>
          {APP_NAME} is built with open-source software, each used under its own licence (MIT, Apache 2.0, ISC, BSD and similar). It also
          uses:
        </p>
        <ul>
          {CREDITS.map((c) => (
            <li key={c.what}>
              <strong>{c.what}:</strong>{" "}
              <a href={c.href} target="_blank" rel="noopener noreferrer" className={linkClass}>
                {c.who}
              </a>
              , {c.licence}.
            </li>
          ))}
        </ul>
      </LegalSection>
    </LegalPage>
  );
}
