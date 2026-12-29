# Fatherhood.School

Subscription video academy for fathers and men considering fatherhood, launching
with the book *Fatherhood in Focus*. The full product spec is
[docs/development-plan.md](docs/development-plan.md).

- **Professional Academy** (paid): structured courses, $19/month or $199/year.
- **Community Voices** (free): short videos (8 minutes max) from approved fathers ("Fellows").

## Stack

Next.js 15 (App Router, TypeScript) · Tailwind CSS 4 · Better Auth · PostgreSQL + Drizzle ORM ·
Stripe Billing · Cloudflare Stream · Vitest

## Getting started

```bash
npm install
cp .env.example .env.local   # fill in values; see "Services" below
npm run db:migrate           # apply drizzle/ migrations to DATABASE_URL
npm run dev                  # http://localhost:3000
```

| Script | What it does |
|---|---|
| `npm run dev` / `build` / `start` | Next.js dev server, production build, production server |
| `npm test` / `test:coverage` | Unit tests (Vitest); set `TEST_DATABASE_URL` to a disposable database to also run the Postgres integration tests |
| `npm run typecheck` / `lint` | TypeScript and ESLint |
| `npm run db:generate` | Generate a migration after editing `src/lib/db/schema.ts` |
| `npm run db:migrate` | Apply migrations (drizzle-kit) |
| `npm run db:migrate:deploy` | Apply migrations with runtime dependencies only (Railway's pre-deploy step) |
| `npm run cron:tick` | Run the scheduled jobs due now, or name some: `npm run cron:tick -- payouts` |
| `npm run themes:seed` | Add or update the starting themes from the book (never overwrites admin edits) |
| `npm run themes:assign` | Run the AI theme classifier on content not yet classified (`--all` to redo everything) |
| `npm run gifts:deliver` | Send scheduled gift emails that are due, and retry failed sends |
| `npm run emails:run` | Enroll people in email sequences and send what's due (what the cron does) |
| `npm run stripe:prices` | Show (or `-- --apply`) the local prices to add to the Stripe plan prices |
| `npm run revenue:settle -- YYYY-MM` | Settle the creator revenue pool for a month (default: last month; the monthly cron does this) |
| `npm run admin:grant -- <email> [role]` | Make an existing account an admin (or `creator`/`user`); how the first admin is made |
| `npm run launch:check [-- --production]` | Check every setting and ask each service whether it's set up as the app needs; changes nothing |
| `npm run stream:setup [-- --watermark <png url>]` | Find the Stream customer code, create the signing key, register the webhook (and watermark) |
| `npm run smoke -- <url> [--signup]` | Open every public page in a browser on desktop and phone; with `--signup`, check joining reaches Stripe Checkout |

Environment variables are validated per integration when first used
(`src/lib/env.ts`), so the app builds and tests run without secrets.

## Services

**Anthropic (AI themes, moderation, quizzes, coach).** Set `ANTHROPIC_API_KEY` to turn on the theme
classifier, the AI pre-screen, quiz drafts and the coach. Without it the site works normally:
content waits, unthemed, for an admin, and the coach says it isn't available.

**Email (Resend).** Set `RESEND_API_KEY` and `EMAIL_FROM` (a sender on a domain verified in
Resend). Without a key, emails are printed to the server log instead of sent. Before sending
sequence emails for real, set `EMAIL_POSTAL_ADDRESS` (US law requires a postal address in
marketing email). Unsubscribe links are signed with `EMAIL_TOKEN_SECRET`, or
`BETTER_AUTH_SECRET` if that's not set; changing the secret breaks links in emails already sent.

**Scheduled jobs.** Set `CRON_SECRET`. Five jobs run on a schedule (`scripts/jobs.mjs`, all UTC):
moderation every 10 minutes, discussion posts the AI couldn't check every 10 (offset by 5), email sequences every 15, gift delivery hourly, organization access daily at
06:00, payouts daily at 16:00
and last month's revenue settlement at 12:00 on the 2nd (the 3rd and 4th catch a missed run).
`scripts/cron-tick.mjs`, run every 5 minutes, calls whichever are due on the web service with
`Authorization: Bearer $CRON_SECRET`; `npm run cron:tick -- payouts` runs one now. Every job is
safe to run twice.

**Postgres.** Any Postgres 15+ (Railway's Postgres in production). Set `DATABASE_URL`.

**Better Auth.** Set `BETTER_AUTH_SECRET` (`openssl rand -base64 32`) and `BETTER_AUTH_URL`.
Google sign-in turns on when `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are set; until then its
button is hidden.
Roles are `user`, `creator` (Fellow) and `admin`; they cannot be set at sign-up.
Paid access is not a role: it is derived from the `subscriptions` table.

**Stripe.**
1. Create a product with two recurring prices ($19/month, $199/year) and set
   `STRIPE_PRICE_MONTHLY` / `STRIPE_PRICE_ANNUAL`.
2. Add a webhook endpoint at `/api/stripe/webhook` for `checkout.session.completed`,
   `checkout.session.async_payment_succeeded`, `customer.subscription.*`, `invoice.paid`,
   `charge.refunded`, `invoice.voided` and `transfer.reversed`, then set `STRIPE_WEBHOOK_SECRET`.
   Locally: `stripe listen --forward-to localhost:3000/api/stripe/webhook`.
3. Turn on the customer portal (members manage billing from `/account`).

**Cloudflare Stream.**
1. Create an API token with *Stream: Edit* and set `CLOUDFLARE_ACCOUNT_ID`,
   `CLOUDFLARE_STREAM_API_TOKEN` and `CLOUDFLARE_STREAM_CUSTOMER_CODE`.
2. Create a signing key (`POST /accounts/{id}/stream/keys`) and set
   `CLOUDFLARE_STREAM_SIGNING_KEY_ID` (the `id`) and `CLOUDFLARE_STREAM_SIGNING_KEY_JWK` (the `jwk`).
3. Register the webhook (`PUT /accounts/{id}/stream/webhook` with
   `notificationUrl=https://<host>/api/stream/webhook`) and set
   `CLOUDFLARE_STREAM_WEBHOOK_SECRET` to the returned secret.
4. Optional: create a watermark profile from the logo PNG
   (`StreamClient.createWatermarkProfile`) and set `CLOUDFLARE_STREAM_WATERMARK_UID`;
   it is then burned into every upload.

## Deploying on Railway

The repository is set up for [Railway](https://railway.com): `railway.json` for the web service and
`railway.cron.json` for the scheduler. Two services and a database, in one Railway project:

1. **Postgres.** Add a PostgreSQL database to the project.
2. **Web service.** New service from this GitHub repository. It reads `railway.json`: builds with
   `npm run build`, applies migrations before each deploy (`npm run db:migrate:deploy`, so a failed
   migration stops the deploy and the old version keeps serving), starts with `npm run start` (Next
   listens on the `PORT` Railway provides) and checks `/api/health`. Set its variables:
   `DATABASE_URL` = `${{Postgres.DATABASE_URL}}`, and everything in `.env.example`. Set
   `NEXT_PUBLIC_APP_URL` and `BETTER_AUTH_URL` to the public URL (your domain once it's attached)
   **before** the first build, because `NEXT_PUBLIC_*` values are baked into the build.
3. **Scheduler service.** A second service from the same repository. In its settings, set the
   config-as-code file path to `/railway.cron.json`. It skips the build and runs
   `node scripts/cron-tick.mjs` every 5 minutes, then exits. Give it just two variables:
   `CRON_SECRET` (the same as the web service; `${{web.CRON_SECRET}}` if the web service is
   named `web`) and `CRON_TARGET_URL` (the web service's public URL, or its private one,
   `http://${{web.RAILWAY_PRIVATE_DOMAIN}}:${{web.PORT}}`, if you set a fixed `PORT` on it).
4. **Domain.** Attach `fatherhood.school` to the web service, then point the webhooks at it:
   Stripe (`/api/stripe/webhook`, `/api/stripe/connect-webhook`) and Cloudflare Stream
   (`/api/stream/webhook`), and add the domain to the R2 bucket's CORS rule.

Settings in `railway.json` override the same settings in the Railway dashboard. Long jobs aren't cut
off as on serverless hosts: the web service is an ordinary long-running Node server.

## How it fits together

```
src/
  app/                      pages and API routes
    api/auth/[...all]       Better Auth
    api/stripe/checkout     start a membership (Stripe Checkout)
    api/stripe/portal       Stripe customer portal
    manifest.ts, offline/   installable app and the page shown without a connection
    coach/, api/coach/...   the AI coach: conversations (streamed), profile, learning path
    admin/organizations, org/[slug], join/  organization licenses: contracts, managers' page, joining
    discussions/, api/discussions/...  posts, groups, follows, the moderation queue
    admin/analytics         membership, revenue, viewing and learning figures
    api/stripe/webhook      sync subscriptions (idempotent)
    api/stripe/connect-webhook  creators' payout account status (Stripe Connect)
    api/studio/payouts/...  payout setup (Stripe onboarding) and the Express dashboard link
    api/admin/payouts/...   send a payout, record one paid another way, settle a month
    api/studio/videos/...   creator uploads (resumable, straight to Cloudflare), edits, resubmission
    api/fellows/apply       apply for Fellow (upload) access
    api/videos/[id]/rating  rate a video, with an optional review
    api/reviews/[id]/helpful  mark a review helpful
    api/resources/[id]/download  access check, then a short-lived R2 link
    api/videos/[id]/comments, api/comments/...  conversation: post, reply, edit, delete, report
    api/videos/[id]/playback  entitlement check, signed URL for paid content
    api/videos/[id]/progress  player heartbeats (views, resume) and "mark complete"
    api/quizzes/[id]/submit   grade a quiz attempt (and issue any certificate it earns)
    api/admin/quizzes/...     quiz editor, AI drafts
    api/email/unsubscribe     one-click unsubscribe (signed link, no sign-in)
    api/email/preferences     change email settings
    api/cron/email-sequences  enroll and send sequence emails
    academy/                course catalog, course pages, lesson player
    community/              Community Voices library and video pages
    learning/               My Learning: continue watching, courses in progress
    admin/courses/          course builder (and each lesson's quiz)
    certificates/[code]     shareable, printable certificate and its verification
    email/unsubscribe       email settings from an email's link (no sign-in)
    admin/emails/           sequence numbers and email previews
    admin/creators/         Fellow applications and access
    studio/                 creator Studio: dashboard, upload, video pages, earnings
    fellows/                about Fellows, and the application form
    search/                 site search
    admin/reviews/          review moderation
    admin/comments/         comment moderation
    admin/collections/      curated collections
    collections/            collections ("Start Here", "Book Companion")
    api/stream/webhook      encoding finished -> review queue (or failed / too long)
  lib/
    config.ts               prices, limits, categories
    entitlements.ts         who may watch / upload (pure, unit-tested)
    stream.ts               Cloudflare Stream client, token signing, webhook verification
    stripe.ts               Stripe client and subscription mapping
    courses/                catalog queries and the course builder
    creators/               Fellow applications, creator uploads, Studio dashboard and earnings
    ratings/                ratings, reviews, helpful votes, review moderation
    search/                 full-text search
    storage/r2.ts           Cloudflare R2: presigned uploads and downloads
    comments/               comments, reports, moderation
    collections/            curated collections
    learning/               quizzes, AI quiz drafts, certificates
    emails/                 email sequences, reply notifications, email settings
    discovery/recommend.ts  "Recommended for you"
    playback/               who may play what, watch sessions and progress
    db/schema.ts            all tables (plan section 5.2)
drizzle/                    SQL migrations
```

**Video lifecycle:** `uploading` → `processing` → `pending_review` → `approved`,
or `rejected` / `changes_requested` / `failed`; approved videos can later be
`unpublished`. Every transition is logged in `video_reviews`.

**Access rules** (`src/lib/entitlements.ts`): approved Community videos are free to
everyone; approved Professional videos need an active membership (or a preview
lesson) and always play through a short-lived signed token; unapproved videos are
visible only to their creator and admins.

## Academy and player

- **Catalog.** `/academy` lists published courses (filter by category) with lesson count,
  length and, for signed-in viewers, progress. A course page shows the outline: free preview
  lessons are marked, the rest are locked for visitors, and members get Start or Continue.
- **Lesson page.** The Cloudflare Stream player (captions, speed, picture-in-picture) with the
  outline beside it, previous/next, "Mark as complete" and "Up next". Visitors on a paid lesson
  see the membership offer instead. Paid lessons always play through a signed token (4 hours).
  A lesson is a free preview only while its course is published.
- **Community Voices.** `/community` lists approved Community videos (free to everyone), by
  theme; each video page has its themes, related videos and a report button.
- **My Learning.** `/learning`: continue watching (with resume position) and courses in progress.
- **Watch tracking** (`src/lib/playback/`). The player sends a heartbeat every 15 seconds while
  playing, on pause and end, and by `sendBeacon` when the tab is hidden. The server credits at
  most the real time elapsed since the last heartbeat (plus 5 seconds), so a tampered client
  can't inflate views. A view counts once per session at 30 seconds, the same threshold the
  revenue pool uses. A lesson completes at 90% or within the last 30 seconds, or by hand.
- **Course builder.** `/admin/courses`: create a draft, add modules and lessons, attach approved
  professional videos, mark previews, reorder, and publish. Publishing requires every lesson
  to have an approved professional video, and classifies the course into themes.

## Fellows and the Studio

- **Becoming a Fellow.** `/fellows` explains the program and takes applications (one open
  application per person). Admins approve or decline at `/admin/creators`, with an optional
  note emailed to the applicant, or grant access by email to an existing account (founding
  Fellows). Access can be removed; published videos stay up.
- **Uploading** (`/studio/upload`). The browser checks the file first (type, size, and the
  8-minute Community limit, when it can read the length), then uploads it resumably (tus,
  50 MB chunks) straight to Cloudflare; our server only starts the upload, with the length
  cap, signed-URL and watermark settings it sets itself. A stopped upload resumes when the
  same file is chosen again. Once the file is in, the video shows as processing until
  Stream's webhook puts it in the review queue.
- **Review status.** Each video page shows its status, the reviewer's notes and the history.
  Details can be edited until the video is published. After a change request the creator
  resubmits (with a note to the reviewer) or uploads a new version, which replaces the old
  file and is screened again. A resubmission is never auto-approved: a person checks it.
  Unpublished videos can be deleted.
- **Dashboard** (`/studio`). Published videos, views and watch time (all time and last 30
  days), rating, a 30-day views chart, and what needs attention.
- **Earnings** (`/studio/earnings`). This month's estimate, computed exactly as settlement
  will, with the two pool requirements as a checklist and views by video; past months with
  per-video breakdowns; payouts and balances. Creators see only their own figures, never the
  pool or anyone else's share.
- **Own views don't count.** A creator watching their own video keeps their place but earns
  no views or pool share.

## Analytics

`/admin/analytics` (`src/lib/analytics/`): the last 7, 30 or 90 days (UTC), each figure compared
with the same number of days before.

- **Membership.** Members today and per day, by plan; monthly recurring revenue (annual plans at a
  twelfth; gifts aren't recurring); memberships started and ended, and churn (ended in the range per
  member at its start). Past days are estimated from each membership's start, period end and
  cancellation, since we keep current rows, not a history.
- **Revenue.** Paid invoices and gift purchases from the revenue ledger, by month for a year, and
  what the range adds to the creator pool. Before Stripe's fees and later refunds.
- **Sign-ups** per day, and how many of those people have become members.
- **Viewing.** Views per day (30 seconds or more, the creator-pool rule), watch time, Academy vs
  Community, signed-in viewers and signed-out views, and the most-watched videos.
- **Learning and community.** Learners and certificates per course, quiz pass rate, comments,
  ratings, videos published, and links to what's waiting (review queue, reports, Fellow applications).

Each chart has a "View as table" twin, and values show on hover and keyboard focus.

## Installable app (PWA) and phones

- **Install.** `src/app/manifest.ts` makes the site installable from Chrome, Edge and Android
  ("Install the app" appears in the footer where the browser offers it) and from Safari's Share >
  Add to Home Screen. It opens on My Learning, full screen in the brand navy, with shortcuts to
  My Learning, Community Voices and the Academy. Icons: `src/app/icon.svg`, `favicon.ico`,
  `apple-icon.png` and `public/icons/` (regular and maskable).
- **Service worker** (`public/sw.js`, registered in production builds only). Pages always come from
  the network and are never cached, so nothing personal stays on a shared phone and nobody sees a
  stale paywall; with no connection, the offline page (`/offline`) is shown instead. Hashed build
  files and icons are cached on first use. API calls and video (Cloudflare) are never touched.
  To ship a change to the worker itself, bump `VERSION` in it; old caches are removed on activate.
- **Phones and tablets.** Below 1280px the header is the logo, search, Join (signed out) and a
  menu with every main and account link as a full-width list (closes on navigation or Escape).
  The installed app pads for notches (`viewport-fit=cover` and safe-area insets). Every page was
  checked at 390px wide, signed out, as a member, a Fellow and an admin, for sideways scrolling.

## AI coach (Phase 3)

`src/lib/coach/`, at `/coach` for members (and admins). Needs `ANTHROPIC_API_KEY`; without it the
coach pages say it isn't available. Non-members see what it does and a link to membership.

- **Conversations.** A member talks through what's happening at home. Replies stream in as they're
  written (`POST /api/coach/messages`, newline-delimited JSON events). The coach is Claude
  (`claude-opus-5-5`, medium effort; `policy.ts`) with two library tools run by the SDK's tool runner:
  `search_library` (published lessons, courses and Community Voices stories, by topic) and
  `read_item` (a lesson's summary and transcript, or a course outline), so it recommends real
  lessons and links them. It also sees who it's talking to: his profile, courses in progress,
  recent watching, certificates and learning path (`context.ts`).
- **Your plan** (`/coach/plan`). The member says where he is (expecting, new dad, teens...), his
  children and what he wants to work on. Claude plans a path of 4-8 lessons, courses and stories
  from the published catalog, each with a sentence on why (`path.ts`, structured output; anything
  not in the catalog is dropped). Steps tick off as he finishes them, and the path shows on My
  Learning. "Plan again" re-plans from his latest progress.
- **Safety.** The instructions (`prompt.ts`) keep the coach to fatherhood, make clear it isn't a
  therapist, doctor or lawyer, and have it give crisis resources (911, 988, the National Domestic
  Violence Hotline, Childhelp) when anyone may be in danger. The same resources are always on the
  page, so help never depends on the model. Lesson text and profile text are treated as data, not
  instructions. A declined request gets a reply with those resources. Requests opt into
  server-side fallbacks, so a safety-classifier decline is retried on Anthropic's recommended model.
- **Privacy and cost.** Conversations are private to the member, who can delete any of them;
  admins see only counts (members, messages, reply tokens) on the analytics page. Only the text of
  each turn is stored. Members can send 40 messages a day, up to 2,000 characters each; the last
  24 messages of a conversation are sent with each turn. The instructions are prompt-cached.
- **Formatting.** Replies use a little Markdown, rendered as React elements (`format.ts`), never
  as HTML; links are kept only to pages on this site.

## Organizations (Phase 3)

`src/lib/organizations/`. Seat licenses sold on contract to fatherhood programs, employers,
universities, the military, courts and faith communities (`/for-organizations` explains the offer).

- **Contracts** (`/admin/organizations`). Our team adds the organization and its billing email, then a
  contract: seats, first and last day, price per seat (set per contract) and payment terms. "Send
  invoice" creates, finalizes and emails a Stripe invoice (card or bank transfer). Access starts on the
  first day while the invoice awaits payment; `invoice.paid` marks it paid, and `invoice.voided` (or
  "Void" here) ends it. A check or wire against a Stripe invoice is marked paid in Stripe ("paid out of
  band"); "Paid without an invoice" records a contract paid outside Stripe, or a free pilot. Renewals
  are a new contract starting the day after the current one ends (access carries straight on); extra
  seats mid-term are a contract for those seats over the same dates.
- **Seats and access.** A father's seat is an ordinary membership row (plan `organization`), kept in
  step with the contracts, so the Academy, the coach, email sequences and analytics treat him as a
  member. Managers use no seat. The daily job (`/api/cron/organizations`) starts access for contracts
  beginning that day. Removing a father, or his leaving, frees the seat; his own account and progress stay.
- **Joining.** Managers (and our team) invite by email: paste a list, one link each, valid 30 days.
  Or they turn on a join code (`ORG-XXXX-XXXX`) to hand out in a class; fathers enter it at `/join`.
  Joining needs an account, and is refused when every seat is taken.
- **Privacy.** When he joins, each father chooses whether the organization sees his name and progress,
  and can change it on his account page. Managers (`/org/{slug}`) always see seats used; progress totals
  (active in 30 days, lessons, certificates, time watched) leave out the fathers who keep theirs private
  when there are fewer than 5 of them, so they can't be worked out by subtraction. Sharing fathers are
  listed with their progress and can be exported as CSV (formula-safe). Coach conversations are never shared.
- **Revenue.** Paid contracts go into the revenue ledger (`organization`), so 25% funds the creator
  pool like memberships; the whole contract counts in the month it's paid.
- **Setup.** Add `invoice.voided` to the main Stripe webhook's events (`invoice.paid` is already there).

## Discussions (Phase 3)

`src/lib/discussions/`, at `/discussions` (in the header). Posts and replies (one level) in a main
feed and in groups, "Me too" reactions, follows, and reply emails. No private messages.

- **Who.** Members (paid, gift or organization seat), Fellows and admins post, reply and react;
  anyone signed in reads, reacts and follows. Signed-out visitors are sent to sign in, and pages
  aren't indexed. Names show as first name and last initial, with Fellow and team badges. Posts are
  plain text, with no links or formatting.
- **Groups** are created by our team at `/admin/discussions` ("Add starter groups" adds Expecting, New
  dads, School-age kids, Dads of teens, Co-parenting, Military dads, Faith and fatherhood and Grieving
  fathers). Members join a group to post in it; anyone can read it and reply. Admins archive groups
  and make people group moderators by email.
- **The AI check** (`screen.ts`, Claude, low effort): every post, reply and edit is read before it
  appears. Clear posts appear at once; posts in a policy area (`policy.ts`: harassment or hate,
  threats, sexual content, possible self-harm, a child's identifying details or safety, someone's
  personal information, spam, dangerous or illegal help) wait for a moderator, and the author is told,
  with crisis resources when he or someone with him may be in danger. A post the check couldn't
  read waits too, and the 10-minute job (`/api/cron/discussions`) tries again. The AI never removes
  anything. Without `ANTHROPIC_API_KEY`, posts appear at once and reports still apply.
- **Reports and moderation.** Readers report a post (one open report each); 3 reporters hide it until a
  moderator decides. The queue (`/discussions/moderate`) shows held, unchecked, reported and hidden
  posts with the AI's reasons and the report reasons; admins see everything, group moderators their
  groups. Moderators approve, hide, restore or remove, from the queue or the post itself.
- **Limits.** 6 posts and replies per person per 10 minutes; posts up to 3,000 characters, replies 2,000.
- **Reply emails.** Whoever started a thread hears about replies, at most once per thread every 6 hours,
  under the "Replies to your comments" email setting.
- **Following** shows the posts of people you follow (the "Following" tab); each person's page lists
  their posts.

## International (Phase 3)

English-speaking countries first: the United States, United Kingdom, Canada, Australia, New Zealand and
Ireland (`src/lib/regions.ts`). Everywhere else is shown US prices in dollars.

- **Local prices.** Each country has its currency and round prices you set in `PRICES` (today: $19/$199,
  £15/£159, €17/€179, CA$25/CA$259, A$29/A$299, NZ$32/NZ$329). `npm run stripe:prices` shows what it would
  change on the two Stripe plan prices, and `-- --apply` adds the local amounts as currency options with
  their tax behavior. A plan price's US amount can't change in Stripe: to change it, create a new price and
  update `STRIPE_PRICE_MONTHLY` / `STRIPE_PRICE_ANNUAL`. Changing a local amount later may need the same.
- **Which country.** The visitor's choice in the footer ("Prices for"), remembered in a cookie; otherwise
  the country of the request (Cloudflare's `CF-IPCountry` header, so put the site behind Cloudflare's proxy
  for this to work), then the browser's language (en-GB), else the US. Prices, the home page button and the
  gift form show local prices; dates on members' pages follow the country's style (22 Nov 2026 in the UK).
- **Checkout.** Memberships and gifts are charged in the visitor's currency. Stripe keeps each customer to
  one currency, so someone who has paid before keeps paying in that currency.
- **Tax.** With `STRIPE_TAX_ENABLED=true`, Checkout calculates and collects sales tax, VAT or GST and asks
  for the billing address it needs. Prices include VAT/GST in the UK, Ireland, Australia and New Zealand,
  and tax is added at checkout in the US and Canada (each currency's tax behavior on the Stripe price). Turn
  it on after setting up Stripe Tax in the dashboard (origin address, then registrations as your accountant
  advises), or Checkout won't start. Organization contracts are invoiced in US dollars without Stripe Tax.
- **Revenue and the creator pool.** The revenue ledger keeps what the customer paid (currency and amount)
  and, as `amount_cents`, the US dollars Stripe settled it for (from the charge's balance transaction). The
  creator pool shares those settled dollars, so currency conversion and its fees are already counted. If
  the settlement isn't available yet, the webhook asks Stripe to retry. Analytics shows recurring revenue
  per currency, not converted.
- **Gifts** are priced in the buyer's currency. A gift becomes billing credit only for a membership in the
  same currency; otherwise the member is asked to contact us.
- **Emails** no longer quote US prices; they link to the pricing page, which shows the local price.
- **Your data** (account page): "Download my data" gives a JSON file of everything we hold about the person;
  "Delete my account" (type DELETE) cancels billing at once and deletes the account and what belongs to it.
  Payment records stay, without the person's name. Fellows with videos or earnings are asked to email us so
  payouts are settled first. The site sets only cookies it needs (sign-in and the chosen country), so no
  cookie banner is required for them.
- **Not yet:** creator payouts are US-only (Stripe Connect accounts are created in the US), and the site is
  in English only; dates, money and numbers are already formatted per country, so another language can follow.

## Mobile apps (Phase 3)

The iOS and Android app is in [`mobile/`](mobile/README.md) (Expo / React Native). Members sign in
with their website account; the app has the Academy, Community Voices, the player, the coach and
30-day offline downloads. It sells nothing and shows no prices (Apple and Google "reader app"
rules), so memberships are still bought on the website.

- **Sign-in.** "Forgot your password?" in the app opens the website's reset page, which is also
  how members who signed up with Google set a password for the app. Better Auth's bearer plugin: the app signs in at `/api/auth/sign-in/email`, keeps
  the token from the `set-auth-token` header in the phone's secure storage, and sends it as
  `Authorization: Bearer …`. Every API route that reads the session accepts it.
- **API.** `/api/mobile/v1`: `me`, `home`, `courses`, `courses/[slug]`, `community`, `videos/[id]`,
  `coach`, `coach/conversations/[id]`, `downloads/[videoId]` (POST to download, DELETE to remove),
  `downloads/check` and `progress`. The player, heartbeats and coach messages use the same endpoints
  as the website. Responses are small and stable because installed apps lag behind the server;
  `me.minAppVersion` (in `src/lib/mobile/api.ts`) asks people on older builds to update.
- **Offline downloads** (`src/lib/mobile/downloads.ts`): members only, up to 40 at a time. The
  first download of a video asks Cloudflare Stream to make its MP4 (`videos.download_ready_at`
  records when it's ready); each download is a signed link with Stream's `downloadable` claim and
  a 30-day license (`offline_licenses`). The app renews licenses when online; they're revoked when
  membership ends or the video is unpublished, and the app then deletes the file. Progress made
  offline is saved when the app syncs (newest record wins), but views and creator-pool time are
  only counted while streaming.

## Passwords

- **Forgot your password?** (`/forgot-password`, linked from sign-in and from the app) emails a
  one-time link that works for an hour. It lands on `/reset-password`, where they choose a new
  password (10+ characters). Setting it signs them out everywhere, including the app.
- **Signed up with Google?** The same link sets a first password, so they can also sign in with
  email and password (the app has no Google sign-in). Google sign-in keeps working. The account
  page's Password card sends the link with one click ("set one" or "change it").
- **Abuse.** The answer is the same whether or not the email has an account. Better Auth allows 3
  requests a minute from one address, and `src/lib/account/password-reset.ts` emails at most 3
  links per account in 15 minutes (later requests are answered but not emailed).

## Lesson downloads

Workbooks, PDFs and insight cards attached to lessons, stored in a private Cloudflare R2 bucket
(`src/lib/courses/resources.ts`, `src/lib/storage/r2.ts`).

- **Adding files.** In the course builder, each lesson has "+ Add download": title, kind
  (workbook, PDF, insight card, other) and the file (PDF, Word, Excel, PowerPoint, PNG or JPEG,
  up to 50 MB). The browser uploads it straight to R2 with a presigned URL bound to the file's
  type; the server records it only after R2 confirms it arrived, taking the size from R2.
  Files can be renamed, reordered and deleted (deleting removes the R2 object too).
- **Downloading.** Whoever may watch the lesson may download its files: members, everyone on a
  free preview lesson, and admins. Each download is an access check and then a redirect to an R2
  link that expires in 5 minutes and saves the file under its original name. Visitors on a paid
  lesson see "For members"; following a download link signs them in first.
- **Setup.** Create a private R2 bucket and an R2 API token with Object Read & Write on it
  (`R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`). Admins' browsers upload directly,
  so add this CORS rule to the bucket (with your site's origin):

  ```json
  [{ "AllowedOrigins": ["https://fatherhood.school"], "AllowedMethods": ["PUT"], "AllowedHeaders": ["content-type"], "MaxAgeSeconds": 3600 }]
  ```

## Conversation (comments)

Under every Community video and lesson (`src/lib/comments/`).

- **Who.** Signed-in viewers who can watch the video, so members only on paid lessons (visitors on a
  paywalled lesson don't see that conversation). One level of replies; a reply to a reply joins the
  thread. Comments show first name and last initial, with "Creator" and "Fatherhood.School" badges.
- **Own comments.** Edit (marked "edited") and delete; a deleted comment with replies stays as a
  placeholder so the thread still reads.
- **Spam brake.** At most 5 comments per person per 10 minutes.
- **Moderation.** Viewers report (one open report per person); at 3 reporters the comment hides
  until an admin decides at `/admin/comments` (reported first): restore (dismisses the reports),
  hide, or remove. Authors see their own hidden comment marked as under review.
- **Reply emails.** Whoever started a conversation gets an email when someone replies (see Email).

## Discovery

- **Collections** (`/collections`, admin at `/admin/collections`): hand-picked, ordered paths of
  courses and Community videos, each with an optional note, such as "Start Here" or "Book Companion".
  Featured collections show as shelves at the top of the Academy and Community Voices. Visitors only
  ever see published collections, and within them only published courses and approved videos.
- **Recommended for you** (`src/lib/discovery/recommend.ts`), on My Learning and Community Voices:
  each person's taste is a weight per theme from what they watched (30s+), finished and rated (4-5
  stars pull toward a theme, 1-2 push away). Unwatched Community videos and unstarted courses are
  scored by theme fit plus a little for good ratings, with the theme shown ("More on Presence").
  Without history, or to fill the list, it shows what's popular (trending, then top rated).
- **Trending** sort on Community Voices: counted views in the last 14 days.

## Quizzes and certificates

`src/lib/learning/`.

- **Quizzes.** Any lesson can have one, edited from the course builder ("Add quiz"): up to 20
  questions, each with one correct answer or "choose all that apply" (2-6 options), an optional
  explanation, and a pass mark (70% by default). A quiz shows on the lesson page only once
  published. Whoever may watch the lesson may take it, as often as they like; signed-out viewers
  of a free preview are asked to sign in. Grading happens on the server, and correct answers
  reach the browser only with the graded attempt, together with each explanation. A question
  counts only when exactly the correct options are chosen.
- **AI drafts.** "Draft questions with AI" asks Claude (`quiz-drafter.ts`) for about five
  questions from the lesson's title, summary and transcript. Drafts go into an unpublished quiz
  for an admin to read and edit before publishing, and never into a published one. Needs
  `ANTHROPIC_API_KEY`; without it the button is hidden.
- **Certificates.** Earned by finishing every available lesson of a published course and passing
  every published quiz in it. Issued once, checked when a lesson is completed (in the
  background), when a quiz is passed (the result says so straight away) and when the course page
  opens. The course page shows progress toward it. Each has a code like `FS-7K3M-9QPX`; the public page
  `/certificates/{code}` is the certificate and its verification, prints to one landscape page
  ("Print / Save as PDF"), and offers its owner "Add to LinkedIn". The name and course title
  are kept as issued. A revoked certificate's page says it's no longer valid. My Learning
  lists a person's certificates.

## Email

`src/lib/emails/`. Admins see every sequence, its numbers and a preview of each email (with a
"Send a test to me" button) at `/admin/emails`.

- **Sequences** (`sequences.ts`), checked every 15 minutes:
  - **Welcome**, for new accounts without a membership: right away (where to start, including a
    free lesson), day 2 (Community Voices), day 5 (what membership includes). Ends if they join.
  - **New member**: right away (where to begin), day 3 (continue the lesson they started, or a nudge
    to start), day 10 (certificates, Community Voices picks). Ends if the membership does.
  - **Come back**, for members who haven't watched anything in 14 days (counted from their latest
    membership start): one email leading with the lesson they left unfinished, or what's new. At
    most once a month; ends if they're watching again.
  - **Win-back**, 3 days after a membership ends: what they finished (progress is kept), then on
    day 30 the courses added since they left, only if there are any. Ends if they rejoin. Once per
    person.
- **Each email is written just before it's sent** from what the person has actually done, so it
  never suggests a finished lesson or a membership they already have, and a step with nothing
  useful to say is skipped rather than sent. Links carry `utm_campaign` tags.
- **Reply notifications.** The person who started a conversation hears about replies to it,
  at most one email per conversation every 6 hours, never for their own replies, and not for
  hidden comments.
- **Settings.** Three things people can turn off: "Getting started and staying on track" (the
  first three sequences), "New courses and news" (win-back) and "Replies to your comments".
  Account, billing, gift and creator review emails are always sent. Every optional email
  has an unsubscribe link (works signed out, confirms before changing anything) and a one-click
  `List-Unsubscribe` header for mail apps (RFC 8058, required by Gmail and Yahoo for bulk
  senders). Settings are also on the account page.
- **Delivery.** Sending is safe to retry and to run twice at once: each email has a unique key,
  used as Resend's idempotency key, and due emails are claimed with a short lease. A failed send
  is retried twice (15 minutes apart), then that email is skipped. Everything sent, skipped or
  failed is logged in `email_sends`.
- **At launch:** the welcome series only goes to accounts under 3 days old and onboarding to
  memberships under a week old, but "Come back" and win-back go to everyone who qualifies on the
  first run.

## Ratings and reviews

- **Who can rate.** Signed-in viewers who have watched at least 30 seconds of a video (or
  marked it complete), on Community videos and Academy lessons. Creators can't rate their own.
  One rating per person per video, editable and removable; the written review is optional.
- **Aggregates.** Each video's average and count are recomputed in the same transaction as
  every change. Course ratings combine their lessons' ratings. Ratings show on cards, video
  and lesson pages and course pages, with a 1-5 star breakdown.
- **Reviews.** Listed by most helpful or newest, signed with first name and last initial.
  Anyone signed in can mark a review helpful (not their own).
- **Top rated** sorting (Community Voices and search) uses a Bayesian average (as if every
  video started with five 4-star ratings), so one 5-star rating doesn't outrank many 4.8s;
  rated videos come before unrated ones.
- **Moderation.** `/admin/reviews` lists recent reviews; hiding one removes its text from the
  site while its stars still count. Editing doesn't bring a hidden review back.

## Search

`/search` (the magnifier in the header) uses Postgres full-text search. Each video, course and
lesson has a generated, GIN-indexed search document (migration 0006): titles weigh most, then
descriptions, tags and lesson summaries, then transcripts and book chapters. English stemming
means "apologizing" finds "apology".

- Finds published courses (directly or through a matching lesson), lessons in published
  courses (including by transcript), approved Community videos, and themes.
- Supports "quoted phrases", *or*, and -exclusions. When a plain query finds nothing it retries
  each word as a prefix, so partly typed words still find something.
- Highlighted snippets show where the words matched. Tabs by type, a category filter, sorting
  (best match, newest, top rated, most viewed) and paging.
- Snippets can quote a few words of a members-only lesson's transcript; the lesson itself
  stays behind the paywall.

## Themes

Themes organize every video and course by topic (for example "Choosing a Partner"),
on `/themes` for members and `/admin/themes` for admins.

- **Starting themes** come from `src/lib/themes/seed.ts` (`npm run themes:seed`): 13 themes
  drawn from the *Fatherhood in Focus* draft (revised July 2026), each citing its chapters.
  Re-running the seed adds new themes and updates unedited ones, never admin edits.
- **AI placement** (`src/lib/themes/classifier.ts`, Claude with structured output): each
  video is classified when it finishes processing, before review. It goes into up to 3
  themes, each with a confidence and a one-line reason. Placements under 55% are dropped.
- **AI themes**: when nothing fits at 75% or better, the AI may propose a new theme. Proposals
  stay private until an admin approves, merges or archives them. The AI reuses pending
  proposals rather than creating duplicates.
- **Admin decisions win**: an admin can place content, remove it (the AI won't put it
  back), edit theme names and descriptions (the AI reads the descriptions), merge themes
  (the AI follows the merge) and archive them.

Tuning lives in `src/lib/themes/policy.ts`.

## Moderation

`/admin/moderation` is the review queue; `src/lib/moderation/` holds the rules (`policy.ts`).

- **AI pre-screen.** When a video finishes processing, Stream is asked for captions. Once the
  transcript is ready (or after 30 minutes), Claude reads the title, description and transcript
  and looks at 4 frames. It rates each policy area from the plan, scores relevance to fatherhood,
  and recommends approve, review or reject. If the AI declines to assess a video, that is
  treated as high risk.
- **Auto-approval is narrow.** Only a Community video that is low risk in every area, at least
  80 relevant, has a transcript, and comes from a creator a person has approved before. Everything
  else goes to the queue. The AI never rejects on its own.
- **Queue.** Ordered by risk, then deadline: Community videos are due within 48 hours, professional
  within 120. Reviewers approve, request changes or reject (a reason is required and goes to the
  creator), and can later unpublish or restore. Every decision is logged and emailed to the creator.
- **Reports.** Signed-in viewers can report a published video (`POST /api/videos/{id}/report`). At
  3 different reporters the video is hidden until an admin decides; admins then dismiss the reports
  or mark them actioned.

## Gift memberships

`/gift` sells 1 year ($199) or 1 month ($19) as a gift; `/redeem` redeems it. Code in
`src/lib/gifts/`.

- **Buying** needs no account. The buyer picks how the code reaches the recipient: emailed
  now, emailed at 8 a.m. (buyer's time) on a chosen date, or handed over in person. Payment
  is a one-time Stripe Checkout. The buyer gets a confirmation with the code either way.
- **Codes** look like `FATHER-ABCD-2345`, avoid look-alike characters, and accept any
  spacing or case. They don't expire.
- **Payment** is confirmed by the Stripe webhook, or by the thank-you page if it arrives
  first; whichever is first sends the emails, exactly once. Gift revenue goes into the
  creator-pool ledger like subscription revenue.
- **Redeeming** needs an account. Without a paid subscription, a gift membership period starts
  (after any time the member already has, so gifts stack). An auto-renewing subscriber gets
  the gift's value as Stripe billing credit instead, which pays their next renewals.
- **Refunds:** a full refund in Stripe voids the gift: an unused code stops working, gift
  membership time ends, or billing credit is reversed.

## Creator revenue share

Same model as Winning Careers (details in plan section 3.5, constants in
`src/lib/revenue/policy.ts`):

- 25% of each month's paid subscription revenue funds the creator pool.
- Eligible creators posted at least 1 approved video this quarter and have a video with
  10+ views this month (a view = 30+ seconds watched).
- Score = 50% videos posted (5 pts each, max 100) + 50% views (1 pt per 10, max 100);
  the pool is split in proportion to score.
- Balances of $20+ become pending payouts; smaller balances carry forward.

Settlement runs automatically on the 2nd of each month (`/api/cron/revenue-settlement`, a day's
margin for late invoice webhooks); admins can also settle a month from `/admin/payouts`, and
`npm run revenue:settle` does the same from a terminal. Re-running a settled month returns the
stored result; `--force` recalculates it unless it has already been paid out.

## Creator payouts (Stripe Connect)

`src/lib/payouts/`. Settlement creates each payout as pending; this sends them.

- **Setting up.** On `/studio/earnings` a Fellow with earnings sets up payouts: we create a Stripe
  Express account (US, individual, `transfers` capability) and send them to Stripe's onboarding for
  their name, bank account and tax details. Stripe keeps those; we never see them. Back on the
  Earnings page we read the account's state straight away; after that the Connect webhook keeps it
  in sync. The page shows what's next (set up, finish, being verified, ready) and, once details are
  in, a link to their Stripe Express dashboard for bank details, deposits and tax forms.
- **Sending.** A payout is a Stripe transfer from the platform balance to the creator's account;
  Stripe then deposits it in their bank on their payout schedule. The creator is emailed when it's sent.
  Admins send from `/admin/payouts` ("Send now"). With `PAYOUTS_AUTO_SEND=true` the daily run
  (`/api/cron/payouts`) also sends every payout that is at least 3 days old (time to check a
  settlement and re-run it before money moves) to creators whose account is ready.
- **Never twice.** Each attempt claims the payout first, uses its own idempotency key, and from the
  second attempt on asks Stripe for a transfer already made for the payout (`transfer_group` is
  the payout id), so an attempt cut off after Stripe accepted it is recorded, not repeated. An
  attempt still "sending" after 15 minutes is checked and retried.
- **When it doesn't go through.** A temporary problem (the platform balance isn't available yet,
  a Stripe outage) keeps the payout waiting with the reason shown, and the next run tries again. A
  refusal (for example a restricted account) marks it failed for an admin to fix and send again.
  A transfer reversed in Stripe returns the payout to failed.
- **Waiting on the creator.** A payout whose creator hasn't finished setup stays reserved for them;
  the daily run emails them once per payout with a link to set up.
- **Paid another way.** Admins can record a payout paid by check or bank transfer, with a note.

Setup:
1. In Stripe, turn on Connect and choose Express accounts. Set your platform's branding and, for
   1099s, turn on tax reporting for connected accounts.
2. Add a second webhook endpoint at `/api/stripe/connect-webhook` that listens to **events on
   connected accounts** for `account.updated` and `account.application.deauthorized`; set
   `STRIPE_CONNECT_WEBHOOK_SECRET`. Locally:
   `stripe listen --forward-connect-to localhost:3000/api/stripe/connect-webhook`.
3. Add `transfer.reversed` to the main webhook endpoint's events.
4. Payouts draw on the platform's available Stripe balance, so leave enough of each month's
   revenue in Stripe (25% of it funds the pool).
5. Once a payout has gone through by hand, turn on `PAYOUTS_AUTO_SEND=true`.

## Code reused from Winning

The Stream client, review-history model, entitlement approach and revenue-pool
policy were ported from `winning-backend-staging` (Python) to TypeScript. Two
Stream parts were corrected on the way, because the original does not match Cloudflare's API: playback tokens are
RS256 JWTs signed with a Stream signing key, and watermarks are applied by profile
at upload time.

## Status

Done: project scaffold, schema and migrations, auth, membership checkout and
billing portal, Stripe sync, Stream uploads and playback, entitlements, marketing
pages, creator revenue-share settlement, AI themes, gift memberships, moderation queue,
course catalog, course builder, video player with watch tracking and progress, Community
Voices library, My Learning, Fellow applications, creator Studio (uploads, review status and
resubmission, dashboard, earnings), ratings and reviews, search, lesson downloads.

Phase 1 is feature-complete. Phase 2 is complete: comments, collections, recommendations, trending, quizzes and certificates, email sequences and reply notifications, automated creator payouts (Stripe Connect), admin analytics, and the installable app (PWA) with a phone and tablet header. Phase 3 so far: the AI coach with personalized learning paths, organization licensing, Discussions (posts, groups, follows), international prices for English-speaking countries with Stripe Tax, and the iOS and Android app (Expo) with offline downloads and the coach. Launch prep: draft legal pages (Terms, Privacy, Refunds, Fellow Agreement) awaiting the
company's details and a lawyer's review, plus the admin, launch-check, Stream setup and smoke-test
scripts. The steps to go live, and who does each, are in [docs/launch.md](docs/launch.md).
