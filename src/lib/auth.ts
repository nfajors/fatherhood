import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { bearer } from "better-auth/plugins/bearer";
import { headers } from "next/headers";
import { CLIENT_IP_HEADERS } from "@/lib/client-ip";
import { getDb, schema } from "@/lib/db";
import type { UserRole } from "@/lib/db/schema";
import { appUrl, authEnv } from "@/lib/env";
import { getMailer } from "@/lib/email";
import { hasPassword, resetPasswordEmail, RESET_POLICY, shouldSendReset } from "@/lib/account/password-reset";

function createAuth() {
  const env = authEnv();
  const google =
    env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
      ? { google: { clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET } }
      : undefined;

  return betterAuth({
    secret: env.BETTER_AUTH_SECRET,
    baseURL: process.env.BETTER_AUTH_URL ?? appUrl(),
    database: drizzleAdapter(getDb(), {
      provider: "pg",
      schema: {
        user: schema.user,
        session: schema.session,
        account: schema.account,
        verification: schema.verification,
      },
    }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 10,
      // Also how people who signed up with Google set a password (the reset adds one).
      resetPasswordTokenExpiresIn: RESET_POLICY.linkMinutes * 60,
      // A new password signs out every device, in case the old one leaked.
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, url }) => {
        const db = getDb();
        if (!(await shouldSendReset(db, user.id))) return;
        await getMailer().send(resetPasswordEmail({ to: user.email, name: user.name, url, hasPassword: await hasPassword(db, user.id) }));
      },
    },
    socialProviders: google,
    advanced: { ipAddress: { ipAddressHeaders: CLIENT_IP_HEADERS } },
    user: {
      additionalFields: {
        // Never settable from sign-up; admins grant creator/admin roles.
        role: { type: "string", required: false, defaultValue: "user", input: false },
        stripeCustomerId: { type: "string", required: false, input: false },
      },
    },
    // bearer: the mobile app sends its session token as "Authorization: Bearer ..." instead of a cookie.
    plugins: [nextCookies(), bearer()],
  });
}

type Auth = ReturnType<typeof createAuth>;
let instance: Auth | undefined;

/** Lazily constructed Better Auth instance. */
export function getAuth(): Auth {
  instance ??= createAuth();
  return instance;
}

export type SessionUser = {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  stripeCustomerId: string | null;
};

/** The signed-in user for the current request, or null. */
export async function getSessionUser(): Promise<SessionUser | null> {
  const result = await getAuth().api.getSession({ headers: await headers() });
  if (!result) return null;
  const u = result.user as typeof result.user & { role?: string; stripeCustomerId?: string | null };
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    role: (u.role as UserRole | undefined) ?? "user",
    stripeCustomerId: u.stripeCustomerId ?? null,
  };
}

/** The signed-in admin, or null for anyone else. */
export async function getAdminUser(): Promise<SessionUser | null> {
  const sessionUser = await getSessionUser();
  return sessionUser?.role === "admin" ? sessionUser : null;
}
