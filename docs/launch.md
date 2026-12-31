# Launch runbook

Everything between "the code is done" and "fatherhood.school is live", in order. Each step says who
does it. **Claude** = done or doable in a Claude session; **Nique** = needs your identity, money,
signature or judgment.

Check progress at any point with `npm run launch:check` (staging) or
`npm run launch:check -- --production` (live site). It reads every setting and asks each service
whether it is set up correctly, and changes nothing.

## Status (December 19, 2026)

| Done | What |
|---|---|
| ✓ | Product built (Phases 1 to 3); 467 tests pass, including the Postgres integration tests |
| ✓ | Draft Terms, Privacy Policy, Refunds, Fellow Agreement at `/terms`, `/privacy`, `/refunds`, `/fellows/agreement`, linked from sign-up, pricing, gifts, Fellow application and uploads |
| ✓ | Scripts: `admin:grant`, `launch:check`, `stream:setup`, `smoke` |
| ✓ | `robots.txt` and `sitemap.xml` |
| ✓ | `fatherhood.school` added to Resend (open and click tracking off); waiting on DNS records, below |
| ✓ | Three LinkedIn post drafts in Typefully, tagged "Fatherhood.School launch" (not scheduled) |

## 1. Decisions (Nique)

Defaults are what the drafts and code assume today. Change any of them by telling Claude.

| Decision | Default now | Where it lives |
|---|---|---|
| Launch date | Not set. Suggest: the book's release date, with a soft launch to Fellows 3 to 4 weeks before | — |
| Legal entity, governing state (the notice address is set) | Not set: pages show "[to be confirmed]" | `src/lib/legal.ts` |
| Lawyer review of the legal pages | Required before launch (`launch:check -- --production` fails until `reviewedOn` is set) | `src/lib/legal.ts` |
| Money-back guarantee | 7 days on new memberships **and** on annual renewals; 14 days in the UK and EU (the law there); unredeemed gifts refundable for 7 days | `/refunds` |
| Creator pool | 25% of membership and organization revenue; 30 days' notice before changing it | `src/lib/revenue/policy.ts`, `/fellows/agreement` |
| Fellow payouts | US Fellows only at launch (Stripe Express, US) | `/fellows/agreement` |
| Book-buyer offer | None yet. Suggest: a reader code for the first month free, or 20% off the first year, printed in the book and on `/book` | Needs a small build (Stripe promotion code at checkout) |
| Phone apps at launch | Web first; apps 4 to 8 weeks later | `mobile/README.md` |
| Postal address for email footers | 115 Conley Road #1141, Columbia, MO 65201, USA (set on staging; set it on production too) | `EMAIL_POSTAL_ADDRESS` |

## 2. Accounts and keys (Nique, with Claude's scripts)

Put keys straight into Railway's variables. Never paste them into a chat.

1. **Domain.** Have the login for the registrar or DNS host for `fatherhood.school`.
2. **Resend.** Already added. Add these DNS records at the DNS host, then tell Claude; it will check
   until Resend says verified:

   | Type | Name | Value | Priority |
   |---|---|---|---|
   | TXT | `resend._domainkey` | `p=MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQC1gQzwWSm+DoB8ICsLzE0tZTuB0Ad5f3zvCFzN2ktfKLdLzFe5+Xs+DT0/K8GWQr8ShlniQtQZulK2QdaaMFnaAsfjSSHbJp+fvNcsC1e38L3qls8Q8rTKGoQ66RBUatxILel6fVhThULqKF8DQHiaaVA+YDh5NdldNzhAxpR/xwIDAQAB` | |
   | MX | `send` | `feedback-smtp.us-east-1.amazonses.com` | 10 |
   | TXT | `send` | `v=spf1 include:amazonses.com ~all` | |
   | CNAME | `rsend` | `send.forge.rmta.net` | |

   Also add a DMARC record (TXT, name `_dmarc`, value `v=DMARC1; p=none; rua=mailto:hello@fatherhood.school`).
   Then create an API key in Resend (sending access, this domain only) for `RESEND_API_KEY`.
   Set up inboxes or forwarding for hello@, privacy@ and copyright@fatherhood.school: the legal pages
   send people there.
3. **Railway.** Create the project: Postgres, the web service and the scheduler service, as in
   README "Deploying on Railway". Start with a staging address (the `*.up.railway.app` domain).
4. **Stripe.** Activate the account (business details, bank account, identity). Then, in **test mode**
   first: the product and two prices ($19/month, $199/year), both webhook endpoints, the customer
   portal, Connect (Express, with 1099 tax reporting) and Stripe Tax (head office address and the
   states or countries you register in). README "Services" and "Creator payouts" list the exact
   events. `npm run stripe:prices -- --apply` adds the local prices. Repeat in live mode for launch.
   Also turn on **Settings → Billing → Subscriptions and emails → Send emails about upcoming
   renewals** (7 days before): a member surprised by a $199 renewal asks for a refund, and
   several US states require the reminder for annual plans.
5. **Cloudflare.** Turn on Stream and R2. Create an API token with *Stream: Edit*, an R2 bucket
   (private) and an R2 token with read and write on it, and the bucket's CORS rule (README "Lesson
   downloads"). Then add the logo PNG to the repository as `public/watermark.png`, deploy, and run
   `npm run stream:setup -- --watermark https://<site>/watermark.png`: it finds
   the customer code, creates the signing key, registers the webhook and makes the watermark, and
   prints the variables to set.
6. **Anthropic.** An API key for `ANTHROPIC_API_KEY`, with a monthly spend limit (the coach allows 40
   messages per member per day).
7. **Google sign-in** (optional but recommended). An OAuth client in Google Cloud with the redirect
   `https://<site>/api/auth/callback/google`; the consent screen links to `/privacy` and `/terms`.

## 3. Staging test (Claude, then Nique)

1. Deploy to the staging address with Stripe **test** keys.
2. `npm run admin:grant -- <your email>` after signing up (on Railway: `railway ssh` into the web
   service, or `railway run` with `DATABASE_PUBLIC_URL` as `DATABASE_URL`).
3. `npm run themes:seed`.
4. `npm run launch:check` until it has no failures.
5. `npm run smoke -- https://<staging> --signup` (Claude can run this from a session).
6. By hand, once each: subscribe with test card 4242 4242 4242 4242, cancel and resubscribe in the
   portal, refund from Stripe, buy and redeem a gift, apply as a Fellow and approve the application,
   upload a Community video from a phone, upload a professional lesson and build a course, download
   a workbook, take a quiz and get a certificate, ask the coach a question, post in Discussions, run
   `npm run revenue:settle` and send one test payout.

## 4. Content (Nique; Claude can help)

- 3 to 5 professional courses from the book, edited and uploaded, with workbooks.
- A logo PNG (transparent, about 600 px wide) for the video watermark.
- 20 to 50 founding Fellows invited (LinkedIn draft 1 and the invitation below), with 10+ approved
  Community Voices videos before launch.
- Update `/book` with the cover, buying links and any reader offer.

## 5. Go live

1. Switch Railway variables to Stripe **live** keys and live prices; set `NEXT_PUBLIC_APP_URL` and
   `BETTER_AUTH_URL` to `https://fatherhood.school`, then redeploy (these are baked into the build).
2. Attach `fatherhood.school` in Railway and add its DNS records.
3. `npm run stream:setup` again (the webhook moves to the real domain); update the Stripe webhook URLs.
4. `npm run launch:check -- --production` with no failures, then `npm run smoke -- https://fatherhood.school`.
5. One real purchase with your own card, then refund it.
6. Turn on `PAYOUTS_AUTO_SEND=true` after the first payout has gone through by hand.
7. Post LinkedIn draft 2; send the launch email below.

---

## Copy

### Founding Fellow invitation (email or DM)

**Subject:** Would you share what you've learned as a father?

Hi [name],

I'm launching Fatherhood.School alongside my book, *Fatherhood in Focus*: serious education for
fathers and the men who will become them. One part of it is Community Voices, short videos (8
minutes or less) from real fathers, free for every dad to watch.

I'm inviting a small group of fathers to be our Founding Fellows, and I'd love you to be one. You'd
record short, honest videos from your phone about what you've learned: what worked, what didn't,
what you wish someone had told you. Every video is reviewed before it's published, and Fellows share
in a creator pool funded by 25% of membership revenue, paid monthly.

If you're in, reply and I'll send your invitation link when we open to Fellows on [date].

Thank you,
Nique

### Launch email (Substack and the book list)

**Subject:** Fatherhood.School is open

The book makes the case that fathers matter. Fatherhood.School is where we do the work.

Starting today you can join the Professional Academy (courses built from *Fatherhood in Focus*, with
workbooks, quizzes and certificates), watch Community Voices (short, honest videos from fathers,
free for everyone), talk things through with the coach, and join Discussions with other dads.

Membership is $199 a year or $19 a month, and every new membership has a 7-day money-back guarantee.
[Reader offer, if any.]

[Join Fatherhood.School](https://fatherhood.school/pricing)

Know a father who should see this? Forward this email, or [give him a membership](https://fatherhood.school/gift).
