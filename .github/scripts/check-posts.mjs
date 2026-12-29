import assert from "node:assert/strict";

async function request(path, expected, token, method = "GET", body) {
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = "Bearer " + token;
  const res = await fetch((process.env.TEST_API || "http://127.0.0.1:5000/api") + path, {
    headers, method, body: JSON.stringify(body),
  });
  assert.equal(res.status, expected, method + " " + path);
  return res.status === 204 ? null : res.json();
}

const register = async (name) => (await request("/auth/register", 201, null, "POST", {
  name, email: name + Date.now() + "@example.com", password: "test-password",
})).token;
const author = await register("Author");
const reader = await register("Reader");
const post = { title: "Private notes", content: "First version" };
const draft = await request("/blogs", 201, author, "POST", { ...post, status: "draft" });
const path = "/blogs/" + draft.id;
assert.equal((await request(path, 200, author)).status, "draft");
assert.equal((await request("/blogs/mine", 200, author))[0].id, draft.id);
assert.ok(!(await request("/blogs", 200)).some((b) => b.id === draft.id));
assert.equal(await request("/blogs?id=" + draft.id, 200), null);
await request(path, 404);
await request(path, 404, reader);
await request(path, 404, reader, "PUT", post);
await request(path, 404, reader, "DELETE");
await request("/ratings", 404, reader, "POST", { blogId: draft.id, rating: 4 });
assert.equal((await request(path, 200, author, "PUT", post)).status, "draft");
await request(path, 200, author, "PUT", { ...post, status: "published" });
assert.equal((await request(path, 200)).status, "published");
await request("/ratings", 200, reader, "POST", { blogId: draft.id, rating: 4 });
await request(path, 204, author, "DELETE");
console.log("Post privacy and publishing passed");
