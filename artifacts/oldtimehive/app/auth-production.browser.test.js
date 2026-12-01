import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { preview } from "vite";
import { chromium } from "playwright-core";

// Exercise the actual production build, not the development preview that signs
// into a sample account. Synthetic API responses stay inside this test.
test("production sign-in loads without preview requests and submits to real auth", { timeout: 60_000 }, async t => {
  const server = await preview({
    configFile: resolve("vite.config.ts"),
    preview: { host: "127.0.0.1", port: 0, strictPort: false },
  });
  t.after(() => new Promise(resolve => server.httpServer.close(resolve)));
  const port = server.httpServer.address().port;
  const browser = await chromium.launch({
    executablePath: "/repl/tools/bin/chromium", args: ["--no-sandbox"],
  });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
  const requests = [];
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.route("**/api/**", async route => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    requests.push({ path, method: request.method() });
    if (path === "/api/auth/cognito/config") {
      return route.fulfill({ json: { enabled: false } });
    }
    if (path === "/api/healthz") return route.fulfill({ json: { status: "ok" } });
    if (path === "/api/auth/login") {
      assert.deepEqual(request.postDataJSON(), { identifier: "browser-test-user", password: "test-password" });
      return route.fulfill({ status: 401, json: { error: "Incorrect email, username, or password." } });
    }
    return route.fulfill({ status: 404, json: { error: "Not found" } });
  });
  await page.goto(`http://127.0.0.1:${port}/`);
  await page.locator("#login").waitFor();
  await page.waitForFunction(() => document.querySelector("#cognito-sign-in")?.textContent === "");
  assert.equal(await page.locator("#err").textContent(), "");
  assert.equal(await page.locator("#preview-enter").count(), 0);
  assert.equal(requests.some(request => request.path.includes("preview-session")), false);
  await page.locator("#email").fill("browser-test-user");
  await page.locator("#pass").fill("test-password");
  await page.locator("#login").click();
  await page.waitForFunction(() => document.querySelector("#err")?.textContent === "Incorrect email, username, or password.");
  assert.equal(await page.locator("#login").isEnabled(), true);
  assert.deepEqual(errors, []);
  const html = readFileSync(resolve("dist/public/index.html"), "utf8");
  const entry = html.match(/src="([^"]*\/assets\/app-[^"]+\.js)"/)?.[1];
  assert.ok(entry, "production entry exists");
  // The startup behavior above is the regression assertion; preview sign-in
  // may not be reachable even if its disabled helper name survives minification.
});
