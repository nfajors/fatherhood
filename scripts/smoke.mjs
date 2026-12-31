/**
 * Smoke test a deployed site in a real browser: npm run smoke -- https://staging.example.com
 *
 * Opens every public page on a desktop and a phone screen and fails on a page that doesn't load, an
 * error in the browser console, a missing legal link, or a page wider than the phone. With --signup it
 * also creates an account (SMOKE_EMAIL, e.g. you+smoke@yourdomain.com; a timestamp is added after the
 * "+") and checks that "Join monthly" opens Stripe Checkout. It never pays: finish a test-card
 * purchase by hand. Screenshots go to ./smoke-screenshots.
 *
 * Needs Playwright with Chromium: npm i -D playwright && npx playwright install chromium
 */
import { mkdir } from "node:fs/promises";
import { createRequire } from "node:module";

const args = process.argv.slice(2);
const base = (args.find((a) => a.startsWith("http")) ?? process.env.SMOKE_URL ?? process.env.NEXT_PUBLIC_APP_URL ?? "").replace(/\/$/, "");
const signup = args.includes("--signup");
if (!base) {
  console.error("Usage: npm run smoke -- <site url> [--signup]");
  process.exit(2);
}

let playwright;
try {
  playwright = await import("playwright");
} catch {
  // A global install is found by require (NODE_PATH), not by import.
  try {
    playwright = createRequire(import.meta.url)("playwright");
  } catch {
    playwright = null;
  }
}
if (!playwright) {
  console.error("Playwright isn't installed: npm i -D playwright && npx playwright install chromium");
  process.exit(2);
}

const PAGES = [
  "/",
  "/pricing",
  "/start",
  "/start?stage=new_dad&focus=presence&time=daily",
  "/academy",
  "/community",
  "/themes",
  "/collections",
  "/search?q=presence",
  "/book",
  "/gift",
  "/redeem",
  "/fellows",
  "/for-organizations",
  "/sign-in",
  "/sign-up",
  "/forgot-password",
  "/terms",
  "/privacy",
  "/refunds",
  "/fellows/agreement",
];
const SCREENS = [
  { name: "desktop", viewport: { width: 1280, height: 900 } },
  { name: "phone", viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
];

const failures = [];
const fail = (where, what) => {
  failures.push(`${where}: ${what}`);
  console.log(`  ✗ ${what}`);
};
const shots = "smoke-screenshots";
await mkdir(shots, { recursive: true });

const browser = await playwright.chromium.launch();
try {
  const health = await fetch(`${base}/api/health`).catch((e) => e);
  if (!(health instanceof Response) || !health.ok) fail("/api/health", health instanceof Response ? `HTTP ${health.status}` : String(health));

  for (const screen of SCREENS) {
    const context = await browser.newContext({ viewport: screen.viewport, isMobile: screen.isMobile, hasTouch: screen.hasTouch });
    const page = await context.newPage();
    for (const path of PAGES) {
      const where = `${screen.name} ${path}`;
      console.log(where);
      const errors = [];
      const onConsole = (m) => m.type() === "error" && errors.push(m.text());
      const onError = (e) => errors.push(e.message);
      page.on("console", onConsole);
      page.on("pageerror", onError);
      const res = await page.goto(`${base}${path}`, { waitUntil: "networkidle", timeout: 30_000 }).catch((e) => e);
      if (!res || res instanceof Error || res.status() >= 400) fail(where, res instanceof Error ? res.message.split("\n")[0] : `HTTP ${res?.status()}`);
      else {
        for (const legal of ["/terms", "/privacy"]) {
          if (!(await page.locator(`footer a[href="${legal}"]`).count())) fail(where, `no footer link to ${legal}`);
        }
        if (screen.isMobile) {
          const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
          if (overflow > 1) fail(where, `page is ${overflow}px wider than the screen`);
        }
        if (/\[to be confirmed\]/.test(await page.content()) && path !== "/") console.log("  ! legal facts still to be confirmed on this page");
      }
      for (const e of errors) fail(where, `console error: ${e.slice(0, 200)}`);
      await page.screenshot({ path: `${shots}/${screen.name}${path.replace(/[/?=]/g, "_") || "_home"}.png`, fullPage: true });
      page.off("console", onConsole);
      page.off("pageerror", onError);
    }
    await context.close();
  }

  if (signup) {
    const email = process.env.SMOKE_EMAIL;
    if (!email || !email.includes("+")) fail("signup", "set SMOKE_EMAIL to an address with a + (you+smoke@yourdomain.com)");
    else {
      console.log("sign up and checkout");
      const address = email.replace("+", `+${Date.now()}.`);
      const context = await browser.newContext();
      const page = await context.newPage();
      await page.goto(`${base}/sign-up?next=/pricing`);
      await page.fill('input[name="name"]', "Smoke Test");
      await page.fill('input[name="email"]', address);
      await page.fill('input[name="password"]', `Smoke-${Date.now()}-pw`);
      await page.click('button[type="submit"]');
      await page.waitForURL(/\/pricing/, { timeout: 20_000 }).catch(() => fail("signup", `didn't reach /pricing after sign-up (at ${page.url()})`));
      if (page.url().includes("/pricing")) {
        await page.getByRole("button", { name: "Join monthly" }).click();
        await page
          .waitForURL(/checkout\.stripe\.com/, { timeout: 30_000 })
          .then(() => console.log(`  ✓ Stripe Checkout opened for ${address}`))
          .catch(() => fail("checkout", `"Join monthly" didn't open Stripe Checkout (at ${page.url()})`));
        await page.screenshot({ path: `${shots}/checkout.png` });
      }
      await context.close();
    }
  }
} finally {
  await browser.close();
}

console.log(failures.length ? `\n${failures.length} problems:\n${failures.map((f) => `  ${f}`).join("\n")}` : "\nAll pages passed.");
process.exit(failures.length ? 1 : 0);
