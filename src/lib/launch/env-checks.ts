/**
 * Launch readiness: what can be told from the environment variables and settings alone, without
 * calling any service. scripts/launch-check.ts adds the live checks (Stripe, Cloudflare, Resend...).
 */
import { missingLegalFacts, type LEGAL } from "@/lib/legal";

export type CheckStatus = "pass" | "warn" | "fail";

export type CheckResult = {
  area: string;
  name: string;
  status: CheckStatus;
  /** What was found, or what to do about it. */
  detail?: string;
};

export type Env = Record<string, string | undefined>;

/** Stripe events the main webhook endpoint must send (src/app/api/stripe/webhook). */
export const STRIPE_WEBHOOK_EVENTS = [
  "checkout.session.completed",
  "checkout.session.async_payment_succeeded",
  "customer.subscription.created",
  "customer.subscription.updated",
  "customer.subscription.deleted",
  "customer.subscription.paused",
  "customer.subscription.resumed",
  "invoice.paid",
  "invoice.voided",
  "charge.refunded",
  "transfer.reversed",
] as const;

/** Events on connected accounts the Connect endpoint must send (src/app/api/stripe/connect-webhook). */
export const STRIPE_CONNECT_EVENTS = ["account.updated", "account.application.deauthorized"] as const;

/** Events a webhook endpoint is missing; "*" means every event. */
export function missingEvents(enabled: readonly string[], required: readonly string[]): string[] {
  return enabled.includes("*") ? [] : required.filter((e) => !enabled.includes(e));
}

const set = (env: Env, key: string) => Boolean(env[key]?.trim());

function result(area: string, name: string, ok: boolean, detail: string, failAs: CheckStatus = "fail"): CheckResult {
  return ok ? { area, name, status: "pass" } : { area, name, status: failAs, detail };
}

function allSet(env: Env, area: string, keys: string[], failAs: CheckStatus = "fail"): CheckResult {
  const missing = keys.filter((k) => !set(env, k));
  return result(area, keys.length === 1 ? keys[0]! : `${keys.length} settings`, missing.length === 0, `Not set: ${missing.join(", ")}`, failAs);
}

function urlOf(value: string | undefined): URL | null {
  try {
    return value ? new URL(value) : null;
  } catch {
    return null;
  }
}

/** The domain an EMAIL_FROM value sends from: "Name <hello@example.com>" → "example.com". */
export function senderDomain(from: string | undefined): string | null {
  const match = from?.match(/@([A-Za-z0-9.-]+\.[A-Za-z]{2,})>?\s*"?$/);
  return match?.[1]?.toLowerCase() ?? null;
}

/**
 * Checks on the environment. `production` is true for the live site (it then requires live Stripe keys
 * and a public https URL); false for staging, where test keys are expected.
 */
export function checkEnvironment(env: Env, options: { production: boolean; legal: typeof LEGAL }): CheckResult[] {
  const out: CheckResult[] = [];
  const { production } = options;

  // --- App and auth
  const app = urlOf(env.NEXT_PUBLIC_APP_URL);
  out.push(
    result(
      "App",
      "NEXT_PUBLIC_APP_URL",
      Boolean(app && app.protocol === "https:" && app.hostname !== "localhost" && !app.pathname.replace(/\/$/, "")),
      app ? `Must be the public https address with no path (is ${env.NEXT_PUBLIC_APP_URL})` : "Not set, or not a URL",
    ),
  );
  if (production && app) {
    out.push(result("App", "Domain", app.hostname === "fatherhood.school", `Live site is on ${app.hostname}, not fatherhood.school`, "warn"));
  }
  out.push(
    result(
      "App",
      "BETTER_AUTH_URL matches",
      Boolean(app) && urlOf(env.BETTER_AUTH_URL)?.origin === app?.origin,
      "BETTER_AUTH_URL must be the same address as NEXT_PUBLIC_APP_URL, or sign-in breaks",
    ),
  );
  out.push(allSet(env, "App", ["DATABASE_URL"]));
  out.push(result("App", "BETTER_AUTH_SECRET", (env.BETTER_AUTH_SECRET?.length ?? 0) >= 32, "Set it to a random value: openssl rand -base64 32"));
  out.push(result("App", "CRON_SECRET", (env.CRON_SECRET?.length ?? 0) >= 24, "Set it to a random value (openssl rand -hex 24); scheduled jobs refuse to run without it"));
  out.push(allSet(env, "App", ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET"], "warn"));

  // --- Stripe
  out.push(allSet(env, "Stripe", ["STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET", "STRIPE_PRICE_MONTHLY", "STRIPE_PRICE_ANNUAL", "STRIPE_CONNECT_WEBHOOK_SECRET"]));
  const key = env.STRIPE_SECRET_KEY ?? "";
  if (key) {
    const live = key.startsWith("sk_live_") || key.startsWith("rk_live_");
    out.push(
      production
        ? result("Stripe", "Live mode", live, "The live site needs a live secret key (sk_live_...); test keys can't take real payments")
        : result("Stripe", "Test mode", !live, "Staging is using a LIVE key: real cards will be charged", "warn"),
    );
  }
  for (const k of ["STRIPE_WEBHOOK_SECRET", "STRIPE_CONNECT_WEBHOOK_SECRET"]) {
    if (set(env, k) && !env[k]!.startsWith("whsec_")) out.push({ area: "Stripe", name: k, status: "fail", detail: "Should start with whsec_" });
    if (env[k] === "whsec_xxx") out.push({ area: "Stripe", name: k, status: "fail", detail: "Still the placeholder from .env.example" });
  }
  out.push(result("Stripe", "Stripe Tax", env.STRIPE_TAX_ENABLED === "true", "STRIPE_TAX_ENABLED is off: no sales tax, VAT or GST is collected", "warn"));
  if (env.PAYOUTS_AUTO_SEND === "true") {
    out.push({ area: "Stripe", name: "PAYOUTS_AUTO_SEND", status: "warn", detail: "On. Fine once one payout has gone through by hand; otherwise turn it off until then" });
  }

  // --- Cloudflare
  out.push(
    allSet(env, "Cloudflare Stream", [
      "CLOUDFLARE_ACCOUNT_ID",
      "CLOUDFLARE_STREAM_API_TOKEN",
      "CLOUDFLARE_STREAM_CUSTOMER_CODE",
      "CLOUDFLARE_STREAM_SIGNING_KEY_ID",
      "CLOUDFLARE_STREAM_SIGNING_KEY_JWK",
      "CLOUDFLARE_STREAM_WEBHOOK_SECRET",
    ]),
  );
  out.push(allSet(env, "Cloudflare Stream", ["CLOUDFLARE_STREAM_WATERMARK_UID"], "warn"));
  out.push(allSet(env, "Cloudflare R2", ["R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY", "R2_BUCKET"]));

  // --- AI
  out.push(allSet(env, "Anthropic", ["ANTHROPIC_API_KEY"]));

  // --- Email
  out.push(allSet(env, "Email", ["RESEND_API_KEY", "EMAIL_POSTAL_ADDRESS"]));
  const domain = senderDomain(env.EMAIL_FROM);
  out.push(result("Email", "EMAIL_FROM", Boolean(domain), `Set it to a sender such as "Fatherhood.School <hello@fatherhood.school>"`));

  // --- Legal
  const missing = missingLegalFacts(options.legal);
  out.push(result("Legal", "Legal pages", missing.length === 0, `Fill in src/lib/legal.ts: ${missing.join(", ")}`, production ? "fail" : "warn"));

  return out;
}

/** Exit status for a set of results: 1 if anything failed. */
export function exitCode(results: CheckResult[]): number {
  return results.some((r) => r.status === "fail") ? 1 : 0;
}
