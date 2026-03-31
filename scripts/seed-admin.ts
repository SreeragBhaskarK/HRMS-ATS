import "dotenv/config";

import { users } from "../drizzle/schema.js";
import { eq } from "drizzle-orm";
import bcrypt from "bcrypt";
import { getDb } from "../server/db.js";
import { ENV } from "../server/_core/env.js";

const SALT_ROUNDS = 10;

async function seedAdmin() {
  const email = "admin@classboxes.com";
  const password = "SuperAdmin@123";
  const name = "Super Admin";
  const role = "admin";

  console.log(`[Seed] Checking if admin user exists: ${email}...`);

  const db = await getDb();
  if (!db) {
    console.error("[Seed] Failed to connect to database");
    process.exit(1);
  }

  const existing = await db
    .select()
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  if (existing.length > 0) {
    console.log("[Seed] Admin user already exists. Updating password...");
    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    await db
      .update(users)
      .set({
        passwordHash,
        isActive: true,
        role: "admin",
      })
      .where(eq(users.id, existing[0].id));
    console.log("[Seed] Admin user updated successfully.");
  } else {
    console.log("[Seed] Admin user not found. Creating...");
    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const openId = `admin_${Date.now()}`;

    await db.insert(users).values({
      openId,
      name,
      email,
      passwordHash,
      role,
      isActive: true,
      loginMethod: "email_password",
    });
    console.log("[Seed] Admin user created successfully.");
  }

  process.exit(0);
}

seedAdmin().catch(err => {
  console.error("[Seed] Error seeding admin:", err);
  process.exit(1);
});
