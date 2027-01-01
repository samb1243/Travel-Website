# Launch checklist

Everything between today and Wayfold being live, in order. The code is built and tested;
most steps need your own accounts, so only you can do them. Full instructions for each
service are in [DEPLOY.md](DEPLOY.md) (step numbers below match). Keep every key and password
in a password manager, never in a file in the repo.

## Live now (14 December 2026)

Wayfold is live at **https://www.wayfold.site** (`wayfold.site` redirects there).

| Service | Set up as |
| ------- | --------- |
| Vercel | Team `wayfold`, project `travel-website`, Hobby plan, functions in London (`lhr1`) |
| Neon | Project `wayfold`, London (`aws-eu-west-2`), Free plan, database `neondb` |
| Domain | `wayfold.site`, bought through Vercel (Vercel DNS) |
| Resend | `wayfold.site` verified (Ireland), sending as `Wayfold <hello@wayfold.site>` |
| MapTiler | Key in `NEXT_PUBLIC_MAPTILER_KEY` |

The old `travel-website-beta-puce.vercel.app` address redirects there.

Rough cost to start: a domain (about £10 a year). Everything else has a free tier, but once
the site earns anything (tips or partner links), Vercel needs its Pro plan (about $20 a month)
and Open-Meteo a commercial plan; see section 1.

## 1. Decide first

- [ ] **The name:** check "Wayfold" isn't taken where you launch: a trademark search (UK IPO,
      EUIPO, USPTO), the domain, and app store and social names. Changing it later is far harder.
      Decided 14 December: trademark it later.
- [x] **Who runs it:** you as a person, or a business. It goes on the privacy policy and terms
      (`LEGAL_NAME`, `LEGAL_EMAIL`; a business also needs `LEGAL_ADDRESS`).
- [x] **Earning or not at launch:** tips and partner links are commercial use. Then Vercel
      Hobby (non-commercial) isn't enough: plan on Pro, and Open-Meteo's commercial plan. Or
      launch without them (leave `SUPPORT_URL` and the partner ids unset) and add them later.
      Decided 14 December: launch without; add tips and partner ids once there's a following.
- [x] **Buy the domain** (`wayfold.site`) through Vercel. Email needs one: without it,
      password resets, reminders and "change email" can't be sent.

## 2. Code (done, 12 December 2026)

- [x] **Package updates:** `npm audit fix` updated `cross-spawn`. One warning is left, in
      `effect`, which only Prisma's command-line tool uses while migrating (never with
      visitors' input); the only fix goes back to Prisma 6, so wait for Prisma's own update and
      run `npm audit` again before launch.
- [x] **Search engines:** `/robots.txt` keeps planning pages, the API and private links out;
      `/sitemap.xml` lists the home page, Explore, sign-up, the legal pages and public trips
      (never unlisted or private ones).
- [x] Add the site to Google Search Console and submit
      `https://www.wayfold.site/sitemap.xml`. Done 14 December: a Domain property for
      wayfold.site (covers www and every page), verified by a TXT record in Vercel's DNS for
      the domain. Keep that record, or Search Console loses the verification.
- [x] Every test passes on the final code (lint, types, unit, integration, browser).

## 3. Accounts and settings

- [x] **Neon** (database), step 1: create a project in the region nearest your users; copy the
      pooled connection string (`DATABASE_URL`) and the direct one (`DIRECT_URL`).
- [x] **Secrets**, step 2: generate a new `BETTER_AUTH_SECRET` for the live site (PowerShell
      command in DEPLOY.md). Never reuse the local one; never change it later. Make a second
      one the same way for `CRON_SECRET` (daily reminder emails).
- [x] **Vercel** (the site), step 3: sign in with GitHub, import `samb1243/Travel-Website`, add
      the settings for Production (table in DEPLOY.md, including `LEGAL_NAME` and
      `LEGAL_EMAIL`), deploy. Then fix `BETTER_AUTH_URL` to the real address and redeploy. Set
      the functions region to match Neon's.
- [x] **Resend** (email), step 4: add and verify your domain (DNS records), create a
      sending-only API key; set `RESEND_API_KEY` and `EMAIL_FROM` in Vercel, redeploy.
- [x] **MapTiler** (maps), step 5: create a key, restrict it to your site's address; set
      `NEXT_PUBLIC_MAPTILER_KEY` in Vercel, redeploy.
- [x] **`NOMINATIM_USER_AGENT`**: `Wayfold (https://www.wayfold.site)` or a contact email.
      Saved as a Secret, so it can't be read back; it was changed at the same time as
      `BETTER_AUTH_URL` moved to www.wayfold.site.
- [x] **MapTiler allowed origins:** `www.wayfold.site` and `wayfold.site` only (tested: other
      sites and requests without a referrer get 403).
- [x] **Database SSL warning** in the logs: the app now asks for `sslmode=verify-full`
      itself (`src/lib/db-url.ts`), so Neon's strings can stay as they are.
- [x] **Old address:** `travel-website-beta-puce.vercel.app` redirects (308) to
      `www.wayfold.site`, keeping the path.
- [x] **Your domain**, step 6: add it in Vercel; update `BETTER_AUTH_URL`,
      `NOMINATIM_USER_AGENT`, MapTiler's allowed origins (and Google's redirect address).
- [ ] **Google sign-in** (optional), step 7: redirect URI
      `https://your-site/api/auth/callback/google`; set both Google settings. Move the OAuth
      consent screen from "Testing" to "In production", or only your test users can sign in.
- [ ] **Claude email reading** (optional): set `ANTHROPIC_API_KEY`, and a monthly spending
      limit in the Anthropic console.
- [x] **Tips** (the first income, 15 December): `SUPPORT_URL` is set in Vercel (Production) to
      https://ko-fi.com/wayfold. Vercel support said the free plan is fine for now with tips; ask
      again before turning on partner links. One-off and monthly tips are both on. On Ko-fi: opt
      out of the 5% fee on one-off tips (it always takes 5% of monthly ones unless you pay for
      Ko-fi Gold). Tips are income: keep a note of them for tax.
- [x] **Feedback form:** `/feedback` links to the Google Form; `FEEDBACK_URL` is set in Vercel
      (Production) to its share link, ending in `/viewform`. Live 15 December, and a test answer
      arrived. To use another form, change `FEEDBACK_URL` and redeploy.
- [ ] **Partner links** (after tips, once there are regular visitors): join GetYourGuide's
      partner programme (`GETYOURGUIDE_PARTNER_ID`). Booking.com now signs partners up through
      affiliate networks (Travelpayouts, or CJ), whose tracking links go in `PARTNER_STAYS_URL`
      rather than `BOOKING_AFFILIATE_ID`; make those links encode place names and leave out
      empty dates first. Other kinds: README → Partner links. Read each programme's terms on
      labelling links.
- [x] Check each service's free-tier limits and terms against how you'll use it. Checked 14
      December (what runs out first, and what happens):
      - **Neon** (1 GB storage, 100 compute hours a month, up to 2 CU): compute runs whenever the
        site is in use and sleeps after 5 idle minutes; roughly 13 hours of use a day at the
        smallest size. Photos and tickets are stored in the database: about 3,000 to 5,000
        photos fit in 1 GB (34 MB used so far). Out of compute: the site is down until next month.
      - **Resend** (100 emails a day, 3,000 a month): reminders all go at 07:00, so this is the
        first limit to hit as people join. Emails over the cap are refused and not retried.
      - **MapTiler** (100,000 requests a month, non-commercial): a map view is 10 to 16 tile
        requests, so about 6,000 to 10,000 map views. Over: maps stop until next month. The free
        plan needs the MapTiler logo, linking to maptiler.com, on every map (added).
      - **Vercel Hobby** (non-commercial; 1 million requests, 4 CPU hours, 100 GB a month):
        plenty for now. Over: the site is paused for up to 30 days. Photos are cached by the CDN.
      - **Open-Meteo** (under 10,000 calls a day, non-commercial) and **Nominatim** (1 search a
        second for the whole site): fine at this size; both cached.
      - **ExchangeRate-API** (open access, free for commercial use too): needs a "Rates By
        Exchange Rate API" link on the pages that use its rates (added to the footer of every page).
      - Going commercial: partner links mean Vercel Pro ($20 a month), MapTiler Flex ($30) and
        an Open-Meteo plan (about $29, or $99 to keep "typical weather", which uses past
        weather). Tips alone are fine on Open-Meteo's free plan. Prices checked 15 December.
        Watch Neon and Resend usage first; they're the ones to upgrade as people join.

## 4. Legal

- [x] Read `/privacy` and `/terms` on the live site: no highlighted "[not set yet]" left.
- [x] Check the list of services on `/privacy` matches what you actually signed up for.
      Google sign-in, Claude and tips now appear on `/privacy` and `/terms` only once they're set
      up, and Neon's region is read from `DATABASE_URL`. Set one up later: redeploy, then check.
- [ ] Have a lawyer look over both pages. They're a careful starting point, not legal advice.
- [ ] UK: check whether you must pay the ICO data protection fee (most people processing
      personal data for a service do; from about £50 a year).
- [x] An inbox for `LEGAL_EMAIL` that you actually read: data requests have a one-month
      deadline. A test alert sent there arrived on 15 December.

## 5. Check the live site (step 8)

- [x] Sign up (the terms box is required), log out, log in.
- [x] Forgot password: the email arrives (check spam the first time) and the link works.
- [ ] Profile → Email and password: change your email; the link arrives at the new address
      and the change shows after opening it.
- [ ] Profile → Signed-in devices: log in on your phone too, then log it out from the computer.
- [x] Vercel **Settings → Cron Jobs → Run** on the reminders job: the result shows in Logs
      (**Request Logs**: the job prints nothing), and a trip starting tomorrow gets its "starts
      tomorrow" email (delivered 14 December).
- [x] Create a trip, find a stop with place search.
- [x] Add a booking.
- [x] Map tab shows MapTiler's map.
- [x] A trip shows its weather.
- [x] Upload a photo.
- [x] Make a trip public: opens logged out at `/t/…`, appears in Explore for others. Share the
      link in a messaging app and check the preview. Checked 14 December with the test trip: opens
      logged out, listed on Explore and in the sitemap, preview tags and image work; the
      confirmation number, private note and email address stay hidden.
- [ ] Subscribe to a trip's calendar in Google Calendar.
- [ ] Phone: Add to Home Screen, open a trip, flight mode on, open it again.
- [ ] Profile → Download or delete: download your data; delete a test account.
- [x] Vercel Logs: no unexpected `[settings]` warnings (none since the MapTiler redeploy).
- [x] `/robots.txt` and `/sitemap.xml` use the live address; private pages redirect to log in.

## 6. Launch day and after

- [x] Load the ten example trips onto the live site, so Explore isn't empty. They're owned by a
      "Wayfold" account that nobody can log in to and that sends no emails
      (`prisma/examples-data.ts`). In Neon: the project → **Connect** → copy the connection
      string, then in PowerShell in the project folder (paste it in place of `<url>`):
      `$env:DATABASE_URL = "<url>"; npm run db:examples; Remove-Item Env:DATABASE_URL`.
      It prints a link for each trip. Running it again replaces them; nobody else's trips are
      touched. To change one, edit `examples-data.ts` and run it again.
      Loaded 2026-12-15: all 10 on Explore with their cover photos and in the sitemap; trip
      pages open logged out and the maps show the MapTiler logo.
- [x] Load the example trips again, now that there are fifteen (added New Zealand, South Africa,
      Vietnam, the Canadian Rockies and Morocco, 2027-01-01): same command as above, after the
      code is live. People who saved one of the first ten still have it saved. The signs on the
      home page point at these trips, and pick up the new ones within an hour or so.
      Loaded 2027-01-01: all 15 open logged out, and are on Explore and in the sitemap.
- [ ] Tell people: share a public trip of your own on Explore too (the demo trips never go live).
- [ ] Watch Vercel Logs and Neon's usage for the first few days.
- [ ] Know how to restore: Neon keeps a short history you can restore from (longer on paid
      plans). Consider a paid plan once people rely on it.
- [ ] Updating later: push to `main`; Vercel deploys it and runs new database migrations first.

## Later

- [ ] Forwarding address for booking emails (needs an inbound email service, e.g. Postmark).
- [ ] With many users: move photos to file storage (Vercel Blob or Cloudflare R2), and place
      search to a paid geocoder.
- [x] Error alerts, so you hear about problems before users do: built in, emailed through Resend
      to `ALERT_EMAIL` (or `LEGAL_EMAIL` if that isn't set). Live 15 December, and a test alert arrived.
      README → Error alerts.
- [x] Weekly numbers (accounts and trips), emailed every Monday to the same address. README →
      Weekly numbers.
- [ ] An uptime checker (e.g. UptimeRobot) on `https://www.wayfold.site/api/health`: error alerts
      can't tell you when the whole site is down.
