import { betterAuth } from "better-auth";
import { describe, expect, it } from "vitest";
import { CLIENT_IP_HEADERS } from "./client-ip";

const auth = betterAuth({
  secret: "a-test-secret-that-is-long-enough-for-better-auth",
  baseURL: "https://fs.test",
  emailAndPassword: { enabled: true },
  rateLimit: { enabled: true },
  advanced: { ipAddress: { ipAddressHeaders: CLIENT_IP_HEADERS } },
});

const signIn = async (ip: string) => {
  const res = await auth.handler(
    new Request("https://fs.test/api/auth/sign-in/email", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "https://fs.test",
        "x-real-ip": ip,
        "x-forwarded-for": `${ip}, 10.0.0.1`,
      },
      body: JSON.stringify({ email: "nobody@example.com", password: "wrong-password" }),
    }),
  );
  return res.status;
};

describe("sign-in rate limit", () => {
  it("stops one visitor's repeated attempts without blocking anyone else", async () => {
    const attempts = [];
    for (let i = 0; i < 4; i++) attempts.push(await signIn("203.0.113.1"));
    expect(attempts).toEqual([401, 401, 401, 429]);
    expect(await signIn("203.0.113.2")).toBe(401);
  });
});
