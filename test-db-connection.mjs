import mysql from "mysql2/promise";

const pool = mysql.createPool(process.env.DATABASE_URL);

try {
  const connection = await pool.getConnection();
  const [rows] = await connection.query("SELECT COUNT(*) as count FROM leads");
  console.log("Leads count:", rows[0].count);
  connection.release();
} catch (error) {
  console.error("Error:", error.message);
}

process.exit(0);
