import test from "node:test";
import assert from "node:assert/strict";
import { callAccountIdFor, localCallUserIdFor } from "./call-identifiers.js";

const accountId = "123e4567-e89b-42d3-a456-426614174001";

test("calls use the Cloudflare account ID for linked local profiles", () => {
  assert.equal(
    callAccountIdFor("local-member-1", id => id === "local-member-1" ? { cloudAccountId: accountId } : null),
    accountId,
  );
});

test("calls keep UUID account IDs and reject unlinked local-only IDs", () => {
  assert.equal(callAccountIdFor(accountId, () => null), accountId);
  assert.equal(callAccountIdFor("local-member-1", () => null), null);
});

test("incoming Cloudflare account IDs resolve back to a local profile when available", () => {
  const users = [{ id: "local-member-1", cloudAccountId: accountId }];
  assert.equal(localCallUserIdFor(accountId, users), "local-member-1");
  assert.equal(localCallUserIdFor(accountId, []), accountId);
});
