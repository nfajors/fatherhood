import { describe, expect, it } from "vitest";
import { LEGAL } from "@/lib/legal";
import { checkEnvironment, exitCode, missingEvents, senderDomain, type Env } from "./env-checks";

const reviewed = { ...LEGAL, entityName: "Example LLC", noticeAddress: "1 Main St", governingState: "Delaware", reviewedOn: "2027-01-05" };

const complete: Env = {
  NEXT_PUBLIC_APP_URL: "https://fatherhood.school",
  BETTER_AUTH_URL: "https://fatherhood.school/",
  DATABASE_URL: "postgres://x",
  BETTER_AUTH_SECRET: "a".repeat(44),
  CRON_SECRET: "b".repeat(48),
  GOOGLE_CLIENT_ID: "g",
  GOOGLE_CLIENT_SECRET: "g",
  STRIPE_SECRET_KEY: "sk_live_123",
  STRIPE_WEBHOOK_SECRET: "whsec_1",
  STRIPE_CONNECT_WEBHOOK_SECRET: "whsec_2",
  STRIPE_PRICE_MONTHLY: "price_m",
  STRIPE_PRICE_ANNUAL: "price_a",
  STRIPE_TAX_ENABLED: "true",
  CLOUDFLARE_ACCOUNT_ID: "acct",
  CLOUDFLARE_STREAM_API_TOKEN: "t",
  CLOUDFLARE_STREAM_CUSTOMER_CODE: "c",
  CLOUDFLARE_STREAM_SIGNING_KEY_ID: "k",
  CLOUDFLARE_STREAM_SIGNING_KEY_JWK: "j",
  CLOUDFLARE_STREAM_WEBHOOK_SECRET: "s",
  CLOUDFLARE_STREAM_WATERMARK_UID: "w",
  R2_ACCESS_KEY_ID: "r",
  R2_SECRET_ACCESS_KEY: "r",
  R2_BUCKET: "b",
  ANTHROPIC_API_KEY: "sk-ant",
  RESEND_API_KEY: "re_1",
  EMAIL_FROM: '"Fatherhood.School <hello@fatherhood.school>"',
  EMAIL_POSTAL_ADDRESS: "PO Box 1",
};

const problems = (env: Env, production = true, legal: typeof LEGAL = reviewed) =>
  checkEnvironment(env, { production, legal })
    .filter((r) => r.status !== "pass")
    .map((r) => `${r.status} ${r.name}`);

describe("checkEnvironment", () => {
  it("passes a complete production setup", () => {
    expect(problems(complete)).toEqual([]);
    expect(exitCode(checkEnvironment(complete, { production: true, legal: reviewed }))).toBe(0);
  });

  it("fails on missing settings and names them", () => {
    const env = { ...complete, RESEND_API_KEY: "", R2_BUCKET: undefined };
    const results = checkEnvironment(env, { production: true, legal: reviewed });
    expect(results.find((r) => r.area === "Cloudflare R2")).toMatchObject({ status: "fail", detail: "Not set: R2_BUCKET" });
    expect(results.find((r) => r.area === "Email" && r.status === "fail")?.detail).toBe("Not set: RESEND_API_KEY");
    expect(exitCode(results)).toBe(1);
  });

  it("requires a public https address that matches the auth URL", () => {
    expect(problems({ ...complete, NEXT_PUBLIC_APP_URL: "http://localhost:3000" })).toContain("fail NEXT_PUBLIC_APP_URL");
    expect(problems({ ...complete, BETTER_AUTH_URL: "https://staging.example.com" })).toEqual(["fail BETTER_AUTH_URL matches"]);
  });

  it("wants live Stripe keys in production and test keys in staging", () => {
    const testKey = { ...complete, STRIPE_SECRET_KEY: "sk_test_1" };
    expect(problems(testKey)).toEqual(["fail Live mode"]);
    expect(problems(testKey, false).filter((p) => p.includes("mode"))).toEqual([]);
    expect(problems(complete, false)).toContain("warn Test mode");
  });

  it("catches placeholder webhook secrets", () => {
    expect(problems({ ...complete, STRIPE_WEBHOOK_SECRET: "whsec_xxx" })).toEqual(["fail STRIPE_WEBHOOK_SECRET"]);
  });

  it("warns about optional features left off", () => {
    expect(problems({ ...complete, STRIPE_TAX_ENABLED: "false", CLOUDFLARE_STREAM_WATERMARK_UID: "", GOOGLE_CLIENT_ID: "" })).toEqual([
      "warn 2 settings",
      "warn Stripe Tax",
      "warn CLOUDFLARE_STREAM_WATERMARK_UID",
    ]);
  });

  it("fails production, and only warns staging, while the legal pages are drafts", () => {
    expect(problems(complete, true, LEGAL)).toEqual(["fail Legal pages"]);
    expect(problems({ ...complete, STRIPE_SECRET_KEY: "sk_test_1" }, false, LEGAL)).toEqual(["warn Legal pages"]);
  });
});

describe("senderDomain", () => {
  it("reads the domain from a sender", () => {
    expect(senderDomain("Fatherhood.School <hello@Fatherhood.School>")).toBe("fatherhood.school");
    expect(senderDomain('"Fatherhood.School <hello@fatherhood.school>"')).toBe("fatherhood.school");
    expect(senderDomain("hello@mail.example.com")).toBe("mail.example.com");
    expect(senderDomain("nobody")).toBeNull();
    expect(senderDomain(undefined)).toBeNull();
  });
});

describe("missingEvents", () => {
  it("lists required events an endpoint doesn't send", () => {
    expect(missingEvents(["invoice.paid"], ["invoice.paid", "charge.refunded"])).toEqual(["charge.refunded"]);
    expect(missingEvents(["*"], ["invoice.paid"])).toEqual([]);
  });
});
