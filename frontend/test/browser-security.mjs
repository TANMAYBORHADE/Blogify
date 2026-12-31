import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { chromium } from "playwright-core";

// This creates test records. Only run on a disposable loopback Compose stack.
const base = process.env.TEST_BASE_URL || "http://localhost:5173";
assert.ok(/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(base));
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const context = await browser.newContext();
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  await page.context().route("https://fonts.**", (route) => route.abort());
  const click = (name) => page.getByRole("button", { name, exact: true }).first().click();
  const visible = (text) => page.getByText(text, { exact: true }).first().waitFor();
  const name = "<em>Writer</em>";
  const title = "<strong>Notebook</strong>";
  const body = "<mark>Plain text</mark>";
  const comment = "<b>Reader</b>";
  await page.goto(base + "/login");
  await click("Register");
  await page.getByPlaceholder("Full Name").fill(name);
  await page.getByPlaceholder("Email").fill(randomUUID() + "@example.org");
  await page.getByPlaceholder("Password (min 8 characters)").fill(randomUUID());
  await click("Create Account");
  await visible("Welcome back");
  await click("Create Blog");
  await page.getByPlaceholder("Post title...").fill(title);
  await page.locator("textarea").first().fill(body);
  await click("Publish blog");
  await page.getByLabel("Add a comment").fill(comment);
  // A textarea can match getByText before its POST completes. Wait for the
  // server-backed article before refreshing and verify persistence again.
  const savedComment = page.locator(".discussion article").getByText(comment, { exact: true });
  await click("Post comment");
  await savedComment.waitFor();
  await page.reload();
  await savedComment.waitFor();
  for (const value of [name, title, body]) await visible(value);
  assert.equal(await page.locator("h1 strong, p mark, article p b, nav em").count(), 0);
  await click("Profile");
  await page.locator(".profile h1").waitFor();
  assert.equal(await page.locator(".profile h1").textContent(), name);
  const second = await page.context().newPage();
  await second.goto(base + "/profile");
  await second.locator(".profile h1").waitFor();
  await click("Logout");
  await second.waitForURL(base + "/login");
  await page.waitForURL(base + "/");
  assert.deepEqual(await page.evaluate(() => [
    localStorage.getItem("blogify_user"), localStorage.getItem("blogify_token"),
  ]), [null, null]);
  console.log("Stored markup renders literally and logout clears local credentials");
} finally {
  await browser.close();
}
