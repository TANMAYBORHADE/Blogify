import pg from "pg";
import env from "../config.js";

const pool = new pg.Pool(
  env.DB_HOST
    ? {
        host: env.DB_HOST,
        port: env.DB_PORT,
        database: env.DB_NAME,
        user: env.DB_USER,
        password: env.DB_PASSWORD,
        ssl: false,
      }
    : { connectionString: env.DATABASE_URL }
);

export default pool;
