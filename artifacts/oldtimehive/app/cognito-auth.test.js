import test from "node:test";
import assert from "node:assert/strict";
import { getCognitoConfiguration } from "./cognito-auth.js";

test("a missing optional secure-login route does not block password sign-in", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async url => {
    assert.equal(url, "/api/auth/cognito/config");
    return new Response("Not found", { status: 404 });
  };
  try {
    assert.deepEqual(await getCognitoConfiguration(), { enabled: false });
  } finally {
    globalThis.fetch = originalFetch;
  }
});
