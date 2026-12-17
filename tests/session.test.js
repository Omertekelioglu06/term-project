import assert from "node:assert/strict";
import { test } from "node:test";
import { createSession, credentialsMatch, verifySession } from "../lib/session.js";

test("login accepts only the configured pair and a signed session", async () => {
  process.env.AUTH_USERNAME = "ada";
  process.env.AUTH_PASSWORD = "local-secret";
  process.env.SESSION_SECRET = "test-secret";
  assert.equal(credentialsMatch("ada", "local-secret"), true);
  assert.equal(credentialsMatch("Ada", "local-secret"), false);
  assert.equal(credentialsMatch("ada", "other"), false);
  const token = await createSession("ada");
  assert.equal(await verifySession(token), true);
  assert.equal(await verifySession(`${token}x`), false);
  assert.equal(await verifySession(""), false);
});
