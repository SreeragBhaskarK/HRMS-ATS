import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import { leads } from "./drizzle/schema.js";

const pool = mysql.createPool({
  host: "localhost",
  user: "root",
  password: "root",
  database: "crm_db",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

const db = drizzle(pool);

try {
  const result = await db.select().from(leads);
  console.log("Leads found:", result.length);
  console.log(result);
} catch (error) {
  console.error("Error:", error.message);
}

process.exit(0);
