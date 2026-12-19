/** Role changes against a real Postgres. Runs only with TEST_DATABASE_URL (tables are truncated). */
import { eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { Database } from "@/lib/db";
import * as schema from "@/lib/db/schema";
import { isRole, setRoleByEmail } from "./roles";

const url = process.env.TEST_DATABASE_URL;

describe("isRole", () => {
  it("accepts only real roles", () => {
    expect(isRole("admin")).toBe(true);
    expect(isRole("creator")).toBe(true);
    expect(isRole("owner")).toBe(false);
  });
});

describe.skipIf(!url)("setRoleByEmail (Postgres)", () => {
  let client: postgres.Sql;
  let db: Database;

  beforeAll(async () => {
    client = postgres(url!, { max: 2, onnotice: () => {} });
    db = drizzle(client, { schema });
    await migrate(db, { migrationsFolder: "drizzle" });
  });
  afterAll(async () => {
    await client?.end();
  });
  beforeEach(async () => {
    await db.execute(sql`truncate "user" cascade`);
    await db.insert(schema.user).values([
      { id: "u1", name: "Marcus", email: "Marcus@Test.dev" },
      { id: "u2", name: "Sam", email: "sam@test.dev" },
    ]);
  });

  const roleOf = async (id: string) => (await db.select({ role: schema.user.role }).from(schema.user).where(eq(schema.user.id, id)))[0]?.role;

  it("makes the first admin, matching the email in any case", async () => {
    expect(await setRoleByEmail(db, "  marcus@test.DEV ", "admin")).toMatchObject({ ok: true, from: "user", to: "admin" });
    expect(await roleOf("u1")).toBe("admin");
  });

  it("says when no account uses the email", async () => {
    expect(await setRoleByEmail(db, "nobody@test.dev", "admin")).toEqual({ ok: false, reason: "no_account" });
  });

  it("won't demote the only admin, but will once there is another", async () => {
    await setRoleByEmail(db, "marcus@test.dev", "admin");
    expect(await setRoleByEmail(db, "marcus@test.dev", "user")).toEqual({ ok: false, reason: "last_admin" });
    await setRoleByEmail(db, "sam@test.dev", "admin");
    expect(await setRoleByEmail(db, "marcus@test.dev", "creator")).toMatchObject({ ok: true, from: "admin", to: "creator" });
    expect(await roleOf("u1")).toBe("creator");
  });

  it("reports an unchanged role", async () => {
    expect(await setRoleByEmail(db, "sam@test.dev", "user")).toMatchObject({ ok: true, from: "user", to: "user" });
  });
});
