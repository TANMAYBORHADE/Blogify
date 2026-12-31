import "dotenv/config";
import { z } from "zod";

const port = z.string().regex(/^\d+$/).transform(Number).pipe(z.int().min(1).max(65535));
const required = z.string().trim().min(1);
const postgresUrl = z.string().refine((value) => {
  try {
    const url = new URL(value);
    // pg merges URL options over the explicit ssl object. Keep one source of truth.
    if ([...url.searchParams.keys()].some((key) => /^ssl/i.test(key))) return false;
    return ["postgres:", "postgresql:"].includes(url.protocol)
      && url.hostname !== "" && url.pathname.length > 1 && url.port !== "0";
  } catch {
    return false;
  }
});

const database = process.env.DB_HOST !== undefined
  ? {
      DB_HOST: required,
      DB_PORT: port.prefault("5432"),
      DB_NAME: required,
      DB_USER: required,
      DB_PASSWORD: z.string().refine((value) => value.trim().length > 0),
    }
  : { DATABASE_URL: postgresUrl };

// An origin has no credentials, path, query, fragment or wildcard.
const origin = z.string().refine((value) => {
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol)
      && !value.includes("*") && value === url.origin;
  } catch {
    return false;
  }
});

const schema = z.object({
  ...database,
  DB_SSL: z.enum(["true", "false"]).default("false").transform((v) => v === "true"),
  DB_SSL_CA_FILE: required.optional(),
  PORT: port.prefault("5000"),
  TRUST_NGINX: z.enum(["true", "false"]).default("false").transform((v) => v === "true"),
  CORS_ORIGIN: process.env.NODE_ENV === "production"
    ? origin
    : origin.default("http://localhost:5173"),
  JWT_SECRET: z.string().min(32)
    .refine((value) => value === value.trim() && !/^(change[-_ ]?me|replace[-_ ]?me|example|placeholder)/i.test(value))
    .refine((value) => !/^(.{1,16})\1+$/.test(value)),
}).refine((settings) => !settings.DB_SSL_CA_FILE || settings.DB_SSL, {
  path: ["DB_SSL_CA_FILE"],
  message: "A CA file requires DB_SSL=true",
});

const result = schema.safeParse(process.env);
if (!result.success) {
  // Only print field names. Validation details can include credentials.
  const fields = new Set(result.error.issues.map((issue) => issue.path.join(".")));
  console.error("Missing or invalid configuration:", [...fields].join(", "));
  if (fields.has("JWT_SECRET")) console.error("Generate a random JWT_SECRET with openssl rand -hex 32.");
  if (fields.has("DATABASE_URL")) console.error("Use a PostgreSQL URL without SSL options. Configure DB_SSL separately.");
  process.exit(1);
}

export default result.data;
