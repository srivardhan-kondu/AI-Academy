/**
 * Applies database migrations, and creates the first admin from SEED_ADMIN_EMAIL and
 * SEED_ADMIN_PASSWORD if there is no admin yet. Safe to run again.
 */
import path from "node:path";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { eq } from "drizzle-orm";
import { hashPassword } from "../lib/auth/password";

async function main() {
  const { db, pool } = await import("../lib/db");
  const { users, userProfiles } = await import("../lib/db/schema");

  await migrate(db, { migrationsFolder: path.resolve("drizzle") });
  console.log("Migrations applied");

  const email = process.env.SEED_ADMIN_EMAIL?.toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;
  const admins = await db.select({ id: users.id }).from(users).where(eq(users.role, "admin")).limit(1);
  if (admins.length) console.log("An admin account already exists");
  else if (!email || !password) console.log("No admin created: set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD");
  else {
    const id = crypto.randomUUID();
    await db.transaction(async (tx) => {
      await tx.insert(users).values({ id, email, passwordHash: await hashPassword(password), role: "admin" });
      await tx.insert(userProfiles).values({ userId: id, displayName: "Admin" });
    });
    console.log(`Admin created: ${email}`);
  }
  await pool.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
