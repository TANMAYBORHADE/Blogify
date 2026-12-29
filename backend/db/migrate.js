import { fileURLToPath } from "node:url";
import { runner } from "node-pg-migrate";
import pool from "./index.js";

export async function migrate(direction = "up") {
  if (!["up", "down"].includes(direction)) throw new Error("Invalid migration direction");
  const client = await pool.connect();
  try {
    return await runner({
      dbClient: client,
      dir: fileURLToPath(new URL("../migrations/", import.meta.url)),
      migrationsTable: "pgmigrations",
      direction,
      count: direction === "down" ? 1 : undefined,
      // Swarm replicas may start together. Serialize changes in PostgreSQL.
      advisoryLockMode: "wait",
      singleTransaction: true,
    });
  } finally {
    // Discard this dedicated session, including any session settings or locks.
    client.release(true);
  }
}
