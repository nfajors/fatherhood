/**
 * Is the site ready to launch? npm run launch:check [-- --production] [-- --offline]
 *
 * Checks the environment variables, then (unless --offline) asks each service whether it is set up the
 * way the app needs: Stripe prices, webhooks, Connect, Tax and the billing portal; Cloudflare Stream's
 * webhook, signing key and watermark; R2 access; the Resend sending domain; the Anthropic key; the
 * database (migrations, an admin, starting content); and the site itself.
 *
 * --production: this is the live site (live Stripe keys, fatherhood.school, reviewed legal pages).
 * Run it on Railway with the web service's variables: `railway run npm run launch:check -- --production`.
 * Exits 1 if anything failed. It only reads; it changes nothing.
 */
import Anthropic from "@anthropic-ai/sdk";
import { count, eq, and, sql } from "drizzle-orm";
import { Resend } from "resend";
import Stripe from "stripe";
import journal from "../drizzle/meta/_journal.json";
import { COACH_POLICY } from "@/lib/coach/policy";
import { PLANS } from "@/lib/config";
import { getDb } from "@/lib/db";
import { courses, themes, user, videos } from "@/lib/db/schema";
import { LEGAL } from "@/lib/legal";
import {
  checkEnvironment,
  exitCode,
  missingEvents,
  senderDomain,
  STRIPE_CONNECT_EVENTS,
  STRIPE_WEBHOOK_EVENTS,
  type CheckResult,
  type CheckStatus,
} from "@/lib/launch/env-checks";
import { R2Storage } from "@/lib/storage/r2";
import { StreamClient } from "@/lib/stream";

const args = new Set(process.argv.slice(2));
const production = args.has("--production");
const offline = args.has("--offline");
const env = process.env;
const results: CheckResult[] = [];

const add = (area: string, name: string, status: CheckStatus, detail?: string) => results.push({ area, name, status, detail });
const pass = (area: string, name: string, detail?: string) => add(area, name, "pass", detail);
const message = (e: unknown) => (e instanceof Error ? e.message : String(e)).split("\n")[0]!.slice(0, 200);

/** Run one group of live checks; a crash becomes a failed check instead of stopping the run. */
async function group(area: string, needs: string[], run: () => Promise<void>) {
  const missing = needs.filter((k) => !env[k]);
  if (missing.length) return add(area, "Live checks", "warn", `Skipped: ${missing.join(", ")} not set`);
  try {
    await run();
  } catch (e) {
    add(area, "Live checks", "fail", message(e));
  }
}

const appUrl = (env.NEXT_PUBLIC_APP_URL ?? "").replace(/\/$/, "");

/** The count from a `select({ n: count() })` query. */
const tally = async (query: Promise<{ n: number }[]>) => (await query)[0]?.n ?? 0;

async function checkSite() {
  await group("Site", ["NEXT_PUBLIC_APP_URL"], async () => {
    for (const path of ["/api/health", "/", "/pricing", "/terms", "/privacy", "/refunds"]) {
      const res = await fetch(`${appUrl}${path}`, { redirect: "manual", signal: AbortSignal.timeout(15_000) }).catch((e: unknown) => e);
      if (res instanceof Response && res.status === 200) pass("Site", path);
      else add("Site", path, "fail", res instanceof Response ? `HTTP ${res.status}` : message(res));
    }
  });
}

async function checkDatabase() {
  await group("Database", ["DATABASE_URL"], async () => {
    const db = getDb();
    const applied = await db.execute<{ n: number }>(sql`select count(*)::int as n from drizzle.__drizzle_migrations`).catch(() => [{ n: 0 }]);
    const n = Number(applied[0]?.n ?? 0);
    const expected = journal.entries.length;
    add("Database", "Migrations", n >= expected ? "pass" : "fail", n >= expected ? undefined : `${n} of ${expected} applied: run npm run db:migrate:deploy`);

    const admins = await tally(db.select({ n: count() }).from(user).where(eq(user.role, "admin")));
    add("Database", "An admin", admins > 0 ? "pass" : "fail", admins > 0 ? `${admins}` : "Sign up, then: npm run admin:grant -- you@example.com");

    const live = await tally(db.select({ n: count() }).from(themes).where(eq(themes.status, "active")));
    add("Database", "Themes", live > 0 ? "pass" : "warn", live > 0 ? `${live}` : "Run npm run themes:seed");

    const published = await tally(db.select({ n: count() }).from(courses).where(eq(courses.published, true)));
    add("Content", "Published courses", published >= 3 ? "pass" : "warn", `${published} published (the plan launches with 3 to 5)`);

    const stories = await tally(db.select({ n: count() }).from(videos).where(and(eq(videos.type, "community"), eq(videos.status, "approved"))));
    add("Content", "Community Voices videos", stories >= 10 ? "pass" : "warn", `${stories} approved`);
  });
}

async function checkStripe() {
  await group("Stripe", ["STRIPE_SECRET_KEY"], async () => {
    const stripe = new Stripe(env.STRIPE_SECRET_KEY!);

    const account = await stripe.accounts.retrieve();
    add("Stripe", "Account can take payments", account.charges_enabled ? "pass" : "fail", account.charges_enabled ? undefined : "Finish account activation in the Stripe dashboard");
    add("Stripe", "Account can pay out", account.payouts_enabled ? "pass" : "warn", account.payouts_enabled ? undefined : "Add a bank account in Stripe");

    for (const plan of ["monthly", "annual"] as const) {
      const id = plan === "monthly" ? env.STRIPE_PRICE_MONTHLY : env.STRIPE_PRICE_ANNUAL;
      if (!id) continue;
      let price: Stripe.Price;
      try {
        price = await stripe.prices.retrieve(id);
      } catch (e) {
        add("Stripe", `${plan} price`, "fail", message(e));
        continue;
      }
      const want = PLANS[plan];
      const ok = price.active && price.currency === "usd" && price.unit_amount === want.amountCents && price.recurring?.interval === want.interval;
      add(
        "Stripe",
        `${plan} price`,
        ok ? "pass" : "fail",
        ok ? undefined : `Expected an active USD ${want.amountCents / 100}/${want.interval} recurring price; found ${price.currency} ${(price.unit_amount ?? 0) / 100}/${price.recurring?.interval ?? "one-time"}${price.active ? "" : " (archived)"}`,
      );
      const local = Object.keys(price.currency_options ?? {}).filter((c) => c !== "usd");
      if (local.length === 0) add("Stripe", `${plan} local prices`, "warn", "No local currencies yet: npm run stripe:prices -- --apply");
    }

    const endpoints = (await stripe.webhookEndpoints.list({ limit: 100 })).data;
    const endpoint = (path: string) => endpoints.find((e) => e.url.replace(/\/$/, "") === `${appUrl}${path}`);
    const main = endpoint("/api/stripe/webhook");
    if (!main) add("Stripe", "Webhook", "fail", `No endpoint at ${appUrl}/api/stripe/webhook`);
    else {
      const missing = missingEvents(main.enabled_events, STRIPE_WEBHOOK_EVENTS);
      add("Stripe", "Webhook", main.status === "enabled" && !missing.length ? "pass" : "fail", missing.length ? `Add events: ${missing.join(", ")}` : main.status === "enabled" ? undefined : "Endpoint is disabled");
    }
    const connect = endpoint("/api/stripe/connect-webhook");
    if (!connect) add("Stripe", "Connect webhook", "fail", `No endpoint at ${appUrl}/api/stripe/connect-webhook (events on connected accounts)`);
    else {
      const missing = missingEvents(connect.enabled_events, STRIPE_CONNECT_EVENTS);
      add("Stripe", "Connect webhook", connect.status === "enabled" && !missing.length ? "pass" : "fail", missing.length ? `Add events: ${missing.join(", ")}` : undefined);
    }

    const portal = await stripe.billingPortal.configurations.list({ active: true, limit: 1 });
    add("Stripe", "Customer portal", portal.data.length ? "pass" : "fail", portal.data.length ? undefined : "Save the customer portal settings once in the Stripe dashboard");

    if (env.STRIPE_TAX_ENABLED === "true") {
      const tax = await stripe.tax.settings.retrieve();
      add("Stripe", "Stripe Tax set up", tax.status === "active" ? "pass" : "fail", tax.status === "active" ? undefined : "Add the head office address and tax registrations in Stripe Tax, or checkout will fail");
    }
  });
}

async function checkStream() {
  await group("Cloudflare Stream", ["CLOUDFLARE_ACCOUNT_ID", "CLOUDFLARE_STREAM_API_TOKEN"], async () => {
    const stream = new StreamClient({ accountId: env.CLOUDFLARE_ACCOUNT_ID!, apiToken: env.CLOUDFLARE_STREAM_API_TOKEN!, customerCode: env.CLOUDFLARE_STREAM_CUSTOMER_CODE ?? "" });
    const hook = await stream.getWebhook();
    const want = `${appUrl}/api/stream/webhook`;
    add("Cloudflare Stream", "Webhook", hook?.notificationUrl === want ? "pass" : "fail", hook?.notificationUrl === want ? undefined : `Points at ${hook?.notificationUrl ?? "nothing"}; run npm run stream:setup`);

    const keys = await stream.listSigningKeys();
    const keyOk = keys.some((k) => k.id === env.CLOUDFLARE_STREAM_SIGNING_KEY_ID);
    add("Cloudflare Stream", "Signing key", keyOk ? "pass" : "fail", keyOk ? undefined : "CLOUDFLARE_STREAM_SIGNING_KEY_ID isn't a key on this account; run npm run stream:setup");

    if (env.CLOUDFLARE_STREAM_WATERMARK_UID) {
      const marks = await stream.listWatermarks();
      const ok = marks.some((m) => m.uid === env.CLOUDFLARE_STREAM_WATERMARK_UID);
      add("Cloudflare Stream", "Watermark", ok ? "pass" : "fail", ok ? undefined : "CLOUDFLARE_STREAM_WATERMARK_UID isn't a watermark on this account");
    }
  });
}

async function checkR2() {
  await group("Cloudflare R2", ["CLOUDFLARE_ACCOUNT_ID", "R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY", "R2_BUCKET"], async () => {
    const r2 = new R2Storage({ accountId: env.CLOUDFLARE_ACCOUNT_ID!, accessKeyId: env.R2_ACCESS_KEY_ID!, secretAccessKey: env.R2_SECRET_ACCESS_KEY!, bucket: env.R2_BUCKET! });
    await r2.head("launch-check/not-a-real-file");
    pass("Cloudflare R2", "Bucket access");
  });
}

async function checkEmail() {
  await group("Email", ["RESEND_API_KEY"], async () => {
    const domain = senderDomain(env.EMAIL_FROM);
    const { data, error } = await new Resend(env.RESEND_API_KEY).domains.list();
    if (error) throw new Error(error.message);
    const found = data?.data.find((d) => d.name === domain);
    add("Email", `Sending domain ${domain}`, found?.status === "verified" ? "pass" : "fail", found ? `Status: ${found.status}; add its DNS records` : "Not added in Resend");
  });
}

async function checkAnthropic() {
  await group("Anthropic", ["ANTHROPIC_API_KEY"], async () => {
    await new Anthropic().models.retrieve(COACH_POLICY.model);
    pass("Anthropic", "API key", `can use ${COACH_POLICY.model}`);
  });
}

const ICON: Record<CheckStatus, string> = { pass: "✓", warn: "!", fail: "✗" };

async function main() {
  results.push(...checkEnvironment(env, { production, legal: LEGAL }));
  if (!offline) {
    await checkSite();
    await checkDatabase();
    await checkStripe();
    await checkStream();
    await checkR2();
    await checkEmail();
    await checkAnthropic();
  }

  console.log(`Launch check (${production ? "production" : "staging"}${offline ? ", settings only" : ""}) for ${appUrl || "(no app URL)"}\n`);
  const areas = [...new Set(results.map((r) => r.area))];
  for (const area of areas) {
    console.log(area);
    for (const r of results.filter((x) => x.area === area)) console.log(`  ${ICON[r.status]} ${r.name}${r.detail ? `: ${r.detail}` : ""}`);
    console.log("");
  }
  const tally = (s: CheckStatus) => results.filter((r) => r.status === s).length;
  console.log(`${tally("pass")} passed, ${tally("warn")} warnings, ${tally("fail")} failed.`);
  process.exit(exitCode(results));
}

main().catch((e: unknown) => {
  console.error(e);
  process.exit(1);
});
