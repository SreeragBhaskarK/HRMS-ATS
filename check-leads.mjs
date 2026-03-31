import { drizzle } from "drizzle-orm/mysql2/http";
import { leads } from "./drizzle/schema.ts";
import { eq } from "drizzle-orm";

const db = drizzle(process.env.DATABASE_URL);

const result = await db
  .select({ id: leads.id, name: leads.name })
  .from(leads)
  .limit(5);
console.log("First 5 leads:", result);
