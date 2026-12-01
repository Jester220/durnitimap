// Applies every file in database/migrations once, in filename order.
// Runs automatically when the server starts, and also with: npm run migrate
const fs = require("fs");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", "..", ".env") });
const mysql = require("mysql2/promise");

async function runMigrations() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    multipleStatements: true,
  });
  try {
    await conn.query(
      `CREATE TABLE IF NOT EXISTS schema_migrations (
         name VARCHAR(150) PRIMARY KEY,
         applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
       )`
    );
    const [rows] = await conn.query("SELECT name FROM schema_migrations");
    const done = new Set(rows.map((r) => r.name));
    const dir = path.join(__dirname, "..", "..", "..", "database", "migrations");
    const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith(".sql")).sort() : [];
    const applied = [];
    for (const file of files) {
      if (done.has(file)) continue;
      await conn.query(fs.readFileSync(path.join(dir, file), "utf8"));
      await conn.query("INSERT INTO schema_migrations (name) VALUES (?)", [file]);
      console.log("Database updated:", file);
      applied.push(file);
    }
    return applied;
  } finally {
    await conn.end();
  }
}

module.exports = { runMigrations };
