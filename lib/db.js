import pg from "pg";
import { DatabaseConfigError } from "./errors.js";

export function getDatabaseUrl() {
  const url = process.env.DATABASE_URL;
  if (!url || !String(url).trim()) {
    throw new DatabaseConfigError();
  }
  return String(url).trim();
}

export function getPool() {
  if (!globalThis.__termProjectPool) {
    globalThis.__termProjectPool = new pg.Pool({ connectionString: getDatabaseUrl() });
  }
  return globalThis.__termProjectPool;
}

export async function closePool() {
  if (globalThis.__termProjectPool) {
    await globalThis.__termProjectPool.end();
    globalThis.__termProjectPool = undefined;
  }
}

export async function checkDatabase() {
  const client = await getPool().connect();
  try {
    await client.query("SELECT 1");
  } finally {
    client.release();
  }
}

export async function withTransaction(fn) {
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch {
      // The original error is the one the caller needs.
    }
    throw error;
  } finally {
    client.release();
  }
}
