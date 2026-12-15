import type { Metadata } from "next";
import Link from "next/link";
import { ContactLine, LegalPage, LegalSection } from "@/components/legal";
import { APP_NAME } from "@/lib/brand";
import { operatorFrom, optionalServicesFrom, PRIVACY_UPDATED, subprocessorsFor } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: `What ${APP_NAME} collects, why, who else handles it, and how to download or delete it.`,
};

const linkClass = "font-medium underline underline-offset-2";

export default function PrivacyPage() {
  const operator = operatorFrom(process.env);
  // Optional services (Google sign-in, Claude, tips) appear only once they're set up
  const on = optionalServicesFrom(process.env);
  return (
    <LegalPage
      title="Privacy policy"
      updated={PRIVACY_UPDATED}
      intro={
        <p>
          {APP_NAME} keeps what you need to plan your trips, and nothing more. We don&apos;t sell your data, show you ads based on it, or
          use it to train AI.
        </p>
      }
    >
      <LegalSection title="Who we are">
        <p>
          {APP_NAME} is run by <ContactLine operator={operator} />. We decide how your data is used (we&apos;re the &ldquo;controller&rdquo;
          under data protection law). Write to us about anything on this page.
        </p>
      </LegalSection>

      <LegalSection title="What we keep">
        <ul>
          <li>
            <strong>Your account:</strong> name, email address, password (stored scrambled, so nobody can read it), profile photo, home
            currency, the passport country you choose, colour and email settings.
          </li>
          <li>
            <strong>Your trips:</strong> stops, bookings, prices, confirmation numbers, notes, documents and photos you upload, packing
            lists, spending, entry checklists, and comments.
          </li>
          <li>
            <strong>Planning together:</strong> who is on each trip, who added or changed what (the activity list), who paid and who owes
            what.
          </li>
          <li>
            <strong>Signing in:</strong> for each device you&apos;re logged in on, the time, IP address and browser, so you stay logged in
            and we can stop misuse (you can see and log out these devices in Profile → Signed-in devices). Counts of recent attempts, to
            limit password guessing.
          </li>
          <li>
            <strong>Emails sent:</strong> which reminders and updates went out, so none is sent twice.
          </li>
        </ul>
        <p>
          Photos you upload have their location and camera details removed. We don&apos;t use analytics, tracking pixels or advertising
          cookies.
        </p>
      </LegalSection>

      <LegalSection title="Why, and on what basis">
        <ul>
          <li>
            <strong>To run the service you signed up for</strong> (performing our contract with you): keeping your trips, letting you share
            them and plan with others, sending password resets.
          </li>
          <li>
            <strong>Reminders and group updates</strong> (our legitimate interest in a useful service; switch them off any time in Profile
            → Emails or from any email).
          </li>
          <li>
            <strong>Keeping the site safe and working</strong> (legitimate interest): rate limits, sign-in records, short-lived server
            logs, and error reports: what broke, on which kind of page and in which browser, with email addresses and links taken out.
          </li>
          <li>
            <strong>Seeing how the site is doing</strong> (legitimate interest): weekly totals, such as how many accounts and trips there
            are. Numbers only, not who they belong to.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="Who can see your trips">
        <ul>
          <li>Private trips: only you, and people you invite to plan with you.</li>
          <li>
            Public and unlisted trips, and family links: the trip&apos;s route and bookings, but never confirmation numbers, private notes,
            documents, spending, comments or your email address.
          </li>
          <li>
            Public and unlisted trips show your name and profile photo as the person who made them, unless you turn that off in Profile →
            Trip privacy (then you&apos;re &ldquo;A {APP_NAME} traveller&rdquo;).
          </li>
          <li>Other planners on a trip see what you add to it, and your name.</li>
        </ul>
      </LegalSection>

      <LegalSection id="subprocessors" title="Services that handle data for us">
        <p>These companies process data on our behalf, only to provide their part of the service:</p>
        <ul className="!list-none divide-y rounded-xl border !pl-0">
          {subprocessorsFor(process.env).map((s) => (
            <li key={s.name} className="grid gap-1 p-4 sm:grid-cols-[11rem_1fr] sm:gap-4">
              <div>
                <a href={s.href} target="_blank" rel="noopener noreferrer" className={linkClass}>
                  {s.name}
                </a>
                <span className="block text-sm text-muted-foreground">{s.where}</span>
              </div>
              <div className="space-y-1">
                <p>
                  <span className="font-medium">{s.purpose}.</span> {s.data}.
                </p>
                <p className="text-sm text-muted-foreground">{s.when}</p>
              </div>
            </li>
          ))}
        </ul>
        <p>
          Some of them are outside the UK and EU; transfers are covered by their data protection terms (standard contractual clauses or an
          adequacy decision).
        </p>
        <p>Also, while you use the site:</p>
        <ul>
          <li>
            Photo links you paste (instead of uploading) load from the site they point to, which then sees your IP address. So do map and
            booking links you open.
          </li>
          <li>
            <Link href="/partners" className={linkClass}>
              Partner links
            </Link>{" "}
            (marked Ad) contain only a place and dates. The partner sees your visit once you open one.
          </li>
          {on.tips && (
            <li>
              If you leave a tip, you pay on the tip site (such as Ko-fi or Stripe), which handles your payment details under its own privacy
              policy. We never see your card details. The tip site may pass on your name, email and any message you leave; we use them only to say
              thanks and keep tax records, and don&apos;t link them to your Wayfold account.
            </li>
          )}
        </ul>
      </LegalSection>

      <LegalSection title="AI">
        {on.claude ? (
          <p>
            We never use your data to train AI. Booking emails go to Anthropic&apos;s Claude only when you press &ldquo;Read it with
            Claude&rdquo;, and only that one email; Anthropic&apos;s commercial terms don&apos;t allow it to train its models on what we send.
          </p>
        ) : (
          <p>We never use your data to train AI, and we don&apos;t send it to any AI service.</p>
        )}
      </LegalSection>

      <LegalSection title="Cookies and storage on your device">
        <ul>
          <li>One cookie keeps you logged in. It&apos;s essential, so there&apos;s nothing to accept or reject.</li>
          <li>
            Your device also stores your light or dark choice, your colours, trips you save for offline use, and spending you add while
            offline, until it&apos;s sent. These never leave your device except to save your own data. Saved trips you delete, or are taken
            off, are removed from the device the next time you open My trips.
          </li>
          <li>No advertising, analytics or tracking cookies, so there&apos;s no cookie banner.</li>
        </ul>
      </LegalSection>

      <LegalSection title="How long we keep it">
        <ul>
          <li>Your account and trips: until you delete them.</li>
          <li>
            Photos you upload: while a trip, booking or your profile uses them. Once nothing does (say, after you delete the trip or
            change the photo), they&apos;re deleted within a few days.
          </li>
          <li>Sign-in records: until you log out or they expire (30 days).</li>
          <li>The activity list on trips: one year. Records of emails sent: about 13 months.</li>
          <li>
            When you delete your account, it&apos;s removed at once; copies in our database host&apos;s backups are overwritten within its
            backup period.
          </li>
        </ul>
      </LegalSection>

      <LegalSection id="your-rights" title="Your choices and rights">
        <ul>
          <li>
            <strong>Download your data:</strong>{" "}
            <Link href="/profile/data" className={linkClass}>
              Profile → Download or delete
            </Link>{" "}
            gives you everything in one file.
          </li>
          <li>
            <strong>Delete your account:</strong> also in Profile → Download or delete, any time. Trips you own are deleted with it, including for
            people you plan with; you&apos;re removed from other people&apos;s trips, and your comments are deleted. Bookings and spending
            you added to their trips stay with the trip, no longer linked to you.
          </li>
          <li>
            <strong>Correct your details:</strong> in Profile → Edit profile, and Email and password. <strong>Stop emails:</strong> in
            Profile → Emails, or the link in any email.
          </li>
          <li>
            You can also ask us for a copy of your data, to correct or delete it, or object to how we use it, by writing to us. You can
            complain to your data protection authority (in the UK, the{" "}
            <a href="https://ico.org.uk/make-a-complaint/" target="_blank" rel="noopener noreferrer" className={linkClass}>
              Information Commissioner&apos;s Office
            </a>
            ).
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="Children">
        <p>{APP_NAME} is for people aged 13 and over. Younger travellers&apos; trips should be planned by a parent&apos;s account.</p>
      </LegalSection>

      <LegalSection title="Changes">
        <p>
          If we change this policy in a way that matters, we&apos;ll say so on the site before it applies. The date at the top shows the
          latest version. See also the{" "}
          <Link href="/terms" className={linkClass}>
            terms of use
          </Link>
          .
        </p>
      </LegalSection>
    </LegalPage>
  );
}
