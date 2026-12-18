const fs = require("fs");
const path = require("path");
const pool = require("./config/db");

(async () => {
  try {
    const sql = fs.readFileSync(
      path.join(__dirname, "..", "sql", "encadreur_migration.sql"),
      "utf8"
    );
    await pool.query(sql);
    console.log("Encadreur database migration completed.");
  } catch (error) {
    console.error("Migration failed:", error.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
})();
