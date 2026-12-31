import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { fileURLToPath } from "node:url";

const key = randomBytes(32).toString("hex");
const url = "postgres://test:private-value@localhost/blogify";
const host = { DB_HOST: "db", DB_NAME: "blogify", DB_USER: "test", DB_PASSWORD: "private-value" };

function check(settings) {
  // Run in isolation so a developer's local .env cannot fill in missing fields.
  return spawnSync(process.execPath, [fileURLToPath(new URL("../config.js", import.meta.url))], {
    env: { DOTENV_CONFIG_PATH: "nonexistent-test.env", ...settings },
    encoding: "utf8",
    timeout: 5000,
  });
}

test("accepts both database modes with default ports", () => {
  for (const db of [{ DATABASE_URL: url }, host]) {
    assert.equal(check({ ...db, JWT_SECRET: key }).status, 0);
  }
});

test("accepts TLS in host and URL mode", () => {
  for (const db of [{ DATABASE_URL: url }, host]) {
    assert.equal(check({ ...db, JWT_SECRET: key, DB_SSL: "true" }).status, 0);
  }
});

const production = { ...host, JWT_SECRET: key, NODE_ENV: "production" };

test("accepts an explicit production origin", () => {
  assert.equal(check({ ...production, CORS_ORIGIN: "https://blog.example.com" }).status, 0);
});

for (const [index, [name, input]] of [
  ["DB_SSL", { ...host, JWT_SECRET: key, DB_SSL: "maybe" }],
  ["DB_SSL_CA_FILE", { ...host, JWT_SECRET: key, DB_SSL_CA_FILE: "ca.pem" }],
  ["DATABASE_URL", { JWT_SECRET: key, DATABASE_URL: url + "?sslmode=disable", DB_SSL: "true" }],
  ["CORS_ORIGIN", production],
  ["CORS_ORIGIN", { ...production, CORS_ORIGIN: "https://*.example.com" }],
  ["CORS_ORIGIN", { ...production, CORS_ORIGIN: "https://example.com/blog" }],
  ["CORS_ORIGIN", { ...production, CORS_ORIGIN: "https://user@example.com" }],
  ["JWT_SECRET", { DATABASE_URL: url }],
  ["JWT_SECRET", { DATABASE_URL: url, JWT_SECRET: "private-value" }],
  ["JWT_SECRET", { DATABASE_URL: url, JWT_SECRET: "change-me-to-a-long-random-string" }],
  ["JWT_SECRET", { DATABASE_URL: url, JWT_SECRET: "a".repeat(64) }],
  ["DATABASE_URL", { JWT_SECRET: key }],
  ["DATABASE_URL", { JWT_SECRET: key, DATABASE_URL: "https://private-value/db" }],
  ["DB_PASSWORD", { JWT_SECRET: key, ...host, DB_PASSWORD: " " }],
  ["DB_PORT", { JWT_SECRET: key, ...host, DB_PORT: "5432abc" }],
  ["PORT", { JWT_SECRET: key, ...host, PORT: "65536" }],
  ["TRUST_NGINX", { JWT_SECRET: key, ...host, TRUST_NGINX: "yes" }],
  ["CORS_ORIGIN", { JWT_SECRET: key, ...host, CORS_ORIGIN: "invalid" }],
].entries()) {
  test(`rejects invalid ${name} without exposing values (case ${index + 1})`, () => {
    const { status, stdout, stderr } = check(input);
    assert.equal(status, 1);
    assert.ok(stderr.includes(name));
    assert.ok(![key, "private-value", input.JWT_SECRET].filter(Boolean)
      .some((value) => (stdout + stderr).includes(value)));
  });
}
