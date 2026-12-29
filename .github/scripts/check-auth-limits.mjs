import assert from "node:assert/strict";

const base = process.env.TEST_BASE_URL || "http://localhost:5173";
const password = "password123";

async function attempt(route, email, pass, expected) {
  const response = await fetch(base + "/api/auth/" + route, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Forwarded-For": "192.0.2.42" },
    body: JSON.stringify({ name: "Student", email, password: pass }),
    signal: AbortSignal.timeout(10000),
  });
  await response.text();
  assert.equal(response.status, expected, route + " returned " + response.status);
  if (expected === 429) assert.ok(Number(response.headers.get("retry-after")) > 1);
}

// The smoke test created both users. This entire sequence uses the same IP.
await attempt("login", "ci@example.com", password, 200);
for (let i = 0; i < 5; i++) {
  await attempt("login", "CI@example.com", "wrong-password", 401);
}
await attempt("login", "ci@example.com", password, 429);
await attempt("login", "other@example.com", password, 200);
await attempt("register", "student@example.com", password, 201);
console.log("Login failures isolated by account. Registration remains available.");
