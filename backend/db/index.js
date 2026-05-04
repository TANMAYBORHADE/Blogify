import pg from "pg";
import dotenv from "dotenv";

dotenv.config();

const { Pool } = pg;

const pool = new Pool(
  process.env.DB_HOST
    ? {
        host: process.env.DB_HOST,
        port: parseInt(process.env.DB_PORT || "5432"),
        database: process.env.DB_NAME,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        ssl: false,  // 👈 just hardcode false, no SSL needed for local Docker postgres
      }
    : {
        connectionString: process.env.DATABASE_URL,
        ssl: false,
      }
);

export default pool;
