/**
 * Changing someone's role from a terminal (npm run admin:grant). Roles can't be chosen at sign-up,
 * so this is how the first admin is made; later admins can be made the same way.
 */
import { eq, sql } from "drizzle-orm";
import type { Database } from "@/lib/db";
import { user, userRole, type UserRole } from "@/lib/db/schema";

export const ROLES = userRole.enumValues;

export function isRole(value: string): value is UserRole {
  return (ROLES as readonly string[]).includes(value);
}

export type RoleChange =
  | { ok: true; email: string; name: string; from: UserRole; to: UserRole }
  | { ok: false; reason: "no_account" | "last_admin" };

/**
 * Give the account with this email the role. Email matching ignores case. Refuses to demote the
 * only admin, so the site can't be left without one.
 */
export async function setRoleByEmail(db: Database, email: string, role: UserRole): Promise<RoleChange> {
  const [found] = await db
    .select({ id: user.id, email: user.email, name: user.name, role: user.role })
    .from(user)
    .where(sql`lower(${user.email}) = ${email.trim().toLowerCase()}`)
    .limit(1);
  if (!found) return { ok: false, reason: "no_account" };

  if (found.role === "admin" && role !== "admin") {
    const [row] = await db.select({ admins: sql<number>`count(*)::int` }).from(user).where(eq(user.role, "admin"));
    if ((row?.admins ?? 0) <= 1) return { ok: false, reason: "last_admin" };
  }

  if (found.role !== role) await db.update(user).set({ role, updatedAt: new Date() }).where(eq(user.id, found.id));
  return { ok: true, email: found.email, name: found.name, from: found.role, to: role };
}
