import { readFileSync } from "node:fs";
import pg from "pg";
import env from "../config.js";

const connection = env.DB_HOST
  ? {
      host: env.DB_HOST,
      port: env.DB_PORT,
      database: env.DB_NAME,
      user: env.DB_USER,
      password: env.DB_PASSWORD,
    }
  : { connectionString: env.DATABASE_URL };

// Both API queries and migrations use the same verified TLS connection.
const ssl = env.DB_SSL
  ? {
      rejectUnauthorized: true,
      ...(env.DB_SSL_CA_FILE && { ca: readFileSync(env.DB_SSL_CA_FILE, "utf8") }),
    }
  : false;

export default new pg.Pool({ ...connection, ssl });
