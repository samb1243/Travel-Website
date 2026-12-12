# Launch checklist

Everything between today and Wayfold being live, in order. The code is built and tested;
most steps need your own accounts, so only you can do them. Full instructions for each
service are in [DEPLOY.md](DEPLOY.md) (step numbers below match). Keep every key and password
in a password manager, never in a file in the repo.

Rough cost to start: a domain (about £10 a year). Everything else has a free tier, but once
the site earns anything (tips or partner links), Vercel needs its Pro plan (about $20 a month)
and Open-Meteo a commercial plan; see section 1.

## 1. Decide first

- [ ] **The name:** check "Wayfold" isn't taken where you launch: a trademark search (UK IPO,
      EUIPO, USPTO), the domain, and app store and social names. Changing it later is far harder.
- [ ] **Who runs it:** you as a person, or a business. It goes on the privacy policy and terms
      (`LEGAL_NAME`, `LEGAL_EMAIL`; a business also needs `LEGAL_ADDRESS`).
- [ ] **Earning or not at launch:** tips and partner links are commercial use. Then Vercel
      Hobby (non-commercial) isn't enough: plan on Pro, and Open-Meteo's commercial plan. Or
      launch without them (leave `SUPPORT_URL` and the partner ids unset) and add them later.
- [ ] **Buy the domain** (any registrar, or through Vercel). Email needs one: without it,
      password resets, reminders and "change email" can't be sent.

## 2. Code (done, 12 December 2026)

- [x] **Package updates:** `npm audit fix` updated `cross-spawn`. One warning is left, in
      `effect`, which only Prisma's command-line tool uses while migrating (never with
      visitors' input); the only fix goes back to Prisma 6, so wait for Prisma's own update and
      run `npm audit` again before launch.
- [x] **Search engines:** `/robots.txt` keeps planning pages, the API and private links out;
      `/sitemap.xml` lists the home page, Explore, sign-up, the legal pages and public trips
      (never unlisted or private ones). Once live, add the site to Google Search Console and
      submit `https://your-site/sitemap.xml`.
- [x] Every test passes on the final code (lint, types, unit, integration, browser).

## 3. Accounts and settings

- [ ] **Neon** (database), step 1: create a project in the region nearest your users; copy the
      pooled connection string (`DATABASE_URL`) and the direct one (`DIRECT_URL`).
- [ ] **Secrets**, step 2: generate a new `BETTER_AUTH_SECRET` for the live site (PowerShell
      command in DEPLOY.md). Never reuse the local one; never change it later. Make a second
      one the same way for `CRON_SECRET` (daily reminder emails).
- [ ] **Vercel** (the site), step 3: sign in with GitHub, import `samb1243/Travel-Website`, add
      the settings for Production (table in DEPLOY.md, including `LEGAL_NAME` and
      `LEGAL_EMAIL`), deploy. Then fix `BETTER_AUTH_URL` to the real address and redeploy. Set
      the functions region to match Neon's.
- [ ] **Resend** (email), step 4: add and verify your domain (DNS records), create a
      sending-only API key; set `RESEND_API_KEY` and `EMAIL_FROM` in Vercel, redeploy.
- [ ] **MapTiler** (maps), step 5: create a key, restrict it to your site's address; set
      `NEXT_PUBLIC_MAPTILER_KEY` in Vercel, redeploy.
- [ ] **`NOMINATIM_USER_AGENT`**: `Wayfold (https://your-site)` or a contact email.
- [ ] **Your domain**, step 6: add it in Vercel; update `BETTER_AUTH_URL`,
      `NOMINATIM_USER_AGENT`, MapTiler's allowed origins (and Google's redirect address).
- [ ] **Google sign-in** (optional), step 7: redirect URI
      `https://your-site/api/auth/callback/google`; set both Google settings. Move the OAuth
      consent screen from "Testing" to "In production", or only your test users can sign in.
- [ ] **Claude email reading** (optional): set `ANTHROPIC_API_KEY`, and a monthly spending
      limit in the Anthropic console.
- [ ] **Tips** (optional): make a Ko-fi, Buy Me a Coffee or Stripe payment link page and set
      `SUPPORT_URL`. Tips are income: keep a note of them for tax.
- [ ] **Partner links** (optional, earns commission): join Booking.com's affiliate partner
      programme and GetYourGuide's partner programme (or one network such as Travelpayouts);
      set `BOOKING_AFFILIATE_ID` and `GETYOURGUIDE_PARTNER_ID`, and `PARTNER_<KIND>_URL` /
      `_NAME` for flights, trains and buses or eSIMs (README → Partner links). Read each
      programme's terms on labelling links.
- [ ] Check each service's free-tier limits and terms against how you'll use it.

## 4. Legal

- [ ] Read `/privacy` and `/terms` on the live site: no highlighted "[not set yet]" left.
- [ ] Check the list of services on `/privacy` matches what you actually signed up for
      (regions, and optional ones like Google, Claude, tips and partners).
- [ ] Have a lawyer look over both pages. They're a careful starting point, not legal advice.
- [ ] UK: check whether you must pay the ICO data protection fee (most people processing
      personal data for a service do; from about £50 a year).
- [ ] An inbox for `LEGAL_EMAIL` that you actually read: data requests have a one-month
      deadline.

## 5. Check the live site (step 8)

- [ ] Sign up (the terms box is required), log out, log in.
- [ ] Forgot password: the email arrives (check spam the first time) and the link works.
- [ ] Profile → Email and password: change your email; the link arrives at the new address
      and the change shows after opening it.
- [ ] Profile → Signed-in devices: log in on your phone too, then log it out from the computer.
- [ ] Vercel **Settings → Cron Jobs → Run** on the reminders job: the result shows in Logs,
      and a trip starting tomorrow gets its "starts tomorrow" email.
- [ ] Create a trip, find a stop with place search, add a booking.
- [ ] Map tab shows MapTiler's map with its credit; a trip shows its weather.
- [ ] Upload a photo.
- [ ] Make a trip public: opens logged out at `/t/…`, appears in Explore for others. Share the
      link in a messaging app and check the preview.
- [ ] Subscribe to a trip's calendar in Google Calendar.
- [ ] Phone: Add to Home Screen, open a trip, flight mode on, open it again.
- [ ] Profile → Download or delete: download your data; delete a test account.
- [ ] Vercel Logs: no unexpected `[settings]` warnings.

## 6. Launch day and after

- [ ] Tell people: share a public trip of your own as the first example on Explore (Explore is
      empty until real people publish trips; the demo trips never go live).
- [ ] Watch Vercel Logs and Neon's usage for the first few days.
- [ ] Know how to restore: Neon keeps a short history you can restore from (longer on paid
      plans). Consider a paid plan once people rely on it.
- [ ] Updating later: push to `main`; Vercel deploys it and runs new database migrations first.

## Later

- [ ] Forwarding address for booking emails (needs an inbound email service, e.g. Postmark).
- [ ] With many users: move photos to file storage (Vercel Blob or Cloudflare R2), and place
      search to a paid geocoder.
- [ ] Error alerts (e.g. Sentry), so you hear about problems before users do.
