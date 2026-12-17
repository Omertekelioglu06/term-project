import assert from "node:assert/strict";
import { test } from "node:test";
import { DatabaseConfigError } from "../lib/errors.js";
import { errorBody } from "../lib/http.js";
import { livenessPayload } from "../lib/health.js";
import { assertLocalDevDatabase } from "../scripts/migrate.js";

test("liveness does not claim the database is ready", () => {
  assert.deepEqual(livenessPayload(), { status: "ok", check: "liveness" });
});

test("missing DATABASE_URL is explicit and does not invent a connection", async () => {
  const previous = process.env.DATABASE_URL;
  delete process.env.DATABASE_URL;
  try {
    const db = await import("../lib/db.js");
    await db.closePool();
    await assert.rejects(() => db.checkDatabase(), (error) => {
      assert.ok(error instanceof DatabaseConfigError);
      assert.match(error.message, /DATABASE_URL/);
      assert.equal(error.message.includes("postgres://"), false);
      return true;
    });
  } finally {
    if (previous === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = previous;
  }
});

test("database failures do not echo connection strings", () => {
  const error = new Error("connect failed postgres://user:supersecret@db.example/app");
  error.code = "ECONNREFUSED";
  const mapped = errorBody(error);
  assert.equal(mapped.status, 503);
  assert.equal(mapped.body.error.includes("supersecret"), false);
  assert.equal(mapped.body.code, "DATABASE_UNAVAILABLE");
});

test("migrations refuse a non-local database and hide the password", () => {
  const previous = process.env.MIGRATE_ALLOWED_HOSTS;
  delete process.env.MIGRATE_ALLOWED_HOSTS;
  try {
    assert.deepEqual(assertLocalDevDatabase("postgres://postgres:postgres@localhost:5432/termproject"), {
      host: "localhost",
      database: "termproject",
    });
    assert.throws(
      () => assertLocalDevDatabase("postgres://postgres:supersecret@db.example:5432/termproject"),
      (error) => {
        assert.match(error.message, /db\.example/);
        assert.equal(error.message.includes("supersecret"), false);
        return true;
      },
    );
  } finally {
    if (previous === undefined) delete process.env.MIGRATE_ALLOWED_HOSTS;
    else process.env.MIGRATE_ALLOWED_HOSTS = previous;
  }
});
