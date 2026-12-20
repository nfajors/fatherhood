/**
 * Set up Cloudflare Stream for this site in one go: npm run stream:setup [-- --watermark <png url>]
 *
 * Needs CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_STREAM_API_TOKEN (Stream: Edit) and NEXT_PUBLIC_APP_URL.
 * Safe to run again: it keeps what is already set up and correct.
 *
 *  1. Finds the account's customer code (from a throwaway upload slot, deleted straight away).
 *  2. Creates a signing key for paid playback, unless CLOUDFLARE_STREAM_SIGNING_KEY_ID is one already.
 *  3. Points the account's webhook at <app>/api/stream/webhook, unless it already does and the
 *     secret is set. Re-registering changes the secret, so update the variable straight away.
 *  4. With --watermark, creates a watermark profile from that PNG (served over https).
 *
 * Prints the variables to set on the Railway web service. They include secrets: paste them straight
 * into Railway, nowhere else.
 */
import { customerCodeFromUrl, StreamClient } from "@/lib/stream";

const env = process.env;
const argv = process.argv.slice(2);
const flag = argv.indexOf("--watermark");
const watermarkUrl = flag >= 0 ? (argv[flag + 1] ?? null) : null;

async function main() {
  const missing = ["CLOUDFLARE_ACCOUNT_ID", "CLOUDFLARE_STREAM_API_TOKEN", "NEXT_PUBLIC_APP_URL"].filter((k) => !env[k]);
  if (missing.length) {
    console.error(`Set ${missing.join(", ")} first (in .env.local, or run with: railway run npm run stream:setup).`);
    process.exit(2);
  }
  const app = env.NEXT_PUBLIC_APP_URL!.replace(/\/$/, "");
  if (!app.startsWith("https://")) {
    console.error(`NEXT_PUBLIC_APP_URL is ${app}: Stream can only send its webhook to a public https address.`);
    process.exit(2);
  }
  const stream = new StreamClient({ accountId: env.CLOUDFLARE_ACCOUNT_ID!, apiToken: env.CLOUDFLARE_STREAM_API_TOKEN!, customerCode: env.CLOUDFLARE_STREAM_CUSTOMER_CODE ?? "" });
  const out: Record<string, string> = {};
  const note = (line: string) => console.log(`• ${line}`);

  // 1. Customer code
  if (env.CLOUDFLARE_STREAM_CUSTOMER_CODE) note(`Customer code already set (${env.CLOUDFLARE_STREAM_CUSTOMER_CODE}).`);
  else {
    const slot = await stream.createDirectUpload({ maxDurationSeconds: 60, creatorId: "stream-setup", requireSignedURLs: false, expiresInSeconds: 300 });
    try {
      const code = customerCodeFromUrl((await stream.getVideo(slot.uid)).preview);
      if (code) {
        out.CLOUDFLARE_STREAM_CUSTOMER_CODE = code;
        note(`Found the customer code: ${code}.`);
      } else note("Couldn't read the customer code: copy it from the Stream dashboard (customer-<code>.cloudflarestream.com).");
    } finally {
      await stream.deleteVideo(slot.uid);
    }
  }

  // 2. Signing key
  const keys = await stream.listSigningKeys();
  if (env.CLOUDFLARE_STREAM_SIGNING_KEY_ID && env.CLOUDFLARE_STREAM_SIGNING_KEY_JWK && keys.some((k) => k.id === env.CLOUDFLARE_STREAM_SIGNING_KEY_ID)) {
    note("Signing key already set up.");
  } else {
    const key = await stream.createSigningKey();
    out.CLOUDFLARE_STREAM_SIGNING_KEY_ID = key.id;
    out.CLOUDFLARE_STREAM_SIGNING_KEY_JWK = key.jwk;
    note(`Created signing key ${key.id}.`);
  }

  // 3. Webhook
  const want = `${app}/api/stream/webhook`;
  const hook = await stream.getWebhook();
  if (hook?.notificationUrl === want && env.CLOUDFLARE_STREAM_WEBHOOK_SECRET) note(`Webhook already points at ${want}.`);
  else {
    const set = await stream.setWebhook(want);
    out.CLOUDFLARE_STREAM_WEBHOOK_SECRET = set.secret;
    note(`Webhook now points at ${want}${hook?.notificationUrl && hook.notificationUrl !== want ? ` (was ${hook.notificationUrl})` : ""}. Its secret changed: update the variable now.`);
  }

  // 4. Watermark
  if (watermarkUrl) {
    const existing = (await stream.listWatermarks()).find((m) => m.name === "Fatherhood.School");
    if (existing && env.CLOUDFLARE_STREAM_WATERMARK_UID === existing.uid) note("Watermark already set up.");
    else {
      const uid = existing?.uid ?? (await stream.createWatermarkProfile({ url: watermarkUrl, name: "Fatherhood.School" }));
      out.CLOUDFLARE_STREAM_WATERMARK_UID = uid;
      note(`${existing ? "Found" : "Created"} watermark profile ${uid}.`);
    }
  } else if (!env.CLOUDFLARE_STREAM_WATERMARK_UID) {
    note("No watermark yet: run again with --watermark https://<host>/watermark.png to burn the logo into every upload.");
  }

  if (Object.keys(out).length === 0) console.log("\nNothing to change: Stream is set up.");
  else {
    console.log("\nSet these on the Railway web service (they include secrets; paste them only into Railway):\n");
    for (const [k, v] of Object.entries(out)) console.log(`${k}=${v}`);
  }
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
