import pool from "./index.js";
import { migrate } from "./migrate.js";

try {
  await migrate(process.argv[2]);
} catch (error) {
  console.error("Migration failed:", error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
