// Applies every file in database/migrations once, in filename order.
// Usage (from the backend folder): npm run migrate
const fs = require("fs");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });
const mysql = require("mysql2/promise");

async function tableExists(conn, table) {
  const [rows] = await conn.query(
    "SELECT 1 FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = ? LIMIT 1",
    [table]
  );
  return rows.length > 0;
}

async function columnExists(conn, table, column) {
  const [rows] = await conn.query(
    "SELECT 1 FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = ? AND column_name = ? LIMIT 1",
    [table, column]
  );
  return rows.length > 0;
}

async function indexExists(conn, table, index) {
  const [rows] = await conn.query(
    "SELECT 1 FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = ? AND index_name = ? LIMIT 1",
    [table, index]
  );
  return rows.length > 0;
}

async function alreadyAppliedToSchema(conn, file) {
  if (file === "m1_evidence_001_report_evidence.sql") {
    return tableExists(conn, "report_evidence");
  }
  if (file === "m2_map_001_office_coordinates.sql") {
    const columns = await Promise.all([
      columnExists(conn, "offices", "latitude"),
      columnExists(conn, "offices", "longitude"),
    ]);
    return columns.every(Boolean) && indexExists(conn, "offices", "idx_office_coords");
  }
  if (file === "m2_transparency_001_scores.sql") {
    return tableExists(conn, "transparency_scores");
  }
  if (file === "m3_moderation_001_report_flags.sql") {
    return tableExists(conn, "report_flags");
  }
  return false;
}

(async () => {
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
    const dir = path.join(__dirname, "..", "..", "database", "migrations");
    const files = fs.readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();
    let applied = 0;
    for (const file of files) {
      if (done.has(file)) continue;
      if (await alreadyAppliedToSchema(conn, file)) {
        await conn.query("INSERT INTO schema_migrations (name) VALUES (?)", [file]);
        console.log("marked as already applied:", file);
        applied++;
        continue;
      }
      await conn.query(fs.readFileSync(path.join(dir, file), "utf8"));
      await conn.query("INSERT INTO schema_migrations (name) VALUES (?)", [file]);
      console.log("applied:", file);
      applied++;
    }
    console.log(applied ? `Done. ${applied} migration(s) applied.` : "Database is up to date.");
  } finally {
    await conn.end();
  }
})().catch((err) => {
  console.error("Migration failed:", err.message);
  process.exit(1);
});
