import assert from "node:assert/strict";

const base = process.env.TEST_BASE_URL || "http://localhost:5173";
const origin = "http://localhost:5173";
const url = base + "/api/blogs";

async function request(method, origin) {
  const headers = origin ? { Origin: origin } : {};
  if (method === "OPTIONS") {
    headers["Access-Control-Request-Method"] = "POST";
    headers["Access-Control-Request-Headers"] = "authorization,content-type";
  }
  const response = await fetch(url, { method, headers, signal: AbortSignal.timeout(10000) });
  const body = await response.text();
  return { status: response.status, headers: response.headers, body };
}

for (const method of ["GET", "OPTIONS"]) {
  const allowed = await request(method, origin);
  assert.equal(allowed.status, method === "GET" ? 200 : 204);
  assert.equal(allowed.headers.get("access-control-allow-origin"), origin);
  const denied = await request(method, "http://localhost.example.com:5173");
  assert.equal(denied.status, 403);
  assert.equal(denied.headers.has("access-control-allow-origin"), false);
}
assert.equal((await request("GET")).status, 200);
console.log("Trusted origin, rejected origin, preflight and no-Origin checks passed");

// Below Express's 100/minute quota. Only nginx should reject this burst.
const results = await Promise.all(Array.from({ length: 40 }, () => request("GET")));
const rejected = results.filter((r) => r.status === 429);
assert.ok(rejected.length > 0 && rejected.length < results.length);
assert.ok(results.every((r) => [200, 429].includes(r.status)));
for (const r of rejected) {
  assert.equal(r.headers.get("retry-after"), "1");
  assert.match(JSON.parse(r.body).message, /burst exceeded/);
}
console.log("nginx returned 429 for", rejected.length, "of 40 requests");
