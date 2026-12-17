import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const migrationsDir = path.join(root, "db", "migrations");

export function assertLocalDevDatabase(connectionString, options = {}) {
  let parsed;
  try {
    parsed = new URL(connectionString);
  } catch {
    throw new Error("DATABASE_URL geçerli bir bağlantı adresi değil.");
  }

  const host = parsed.hostname;
  const extra = String(process.env.MIGRATE_ALLOWED_HOSTS || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  const allowed = new Set(["localhost", "127.0.0.1", "::1", ...extra]);
  if (!options.allowRemote && !allowed.has(host)) {
    throw new Error(
      `Migration durduruldu. Hedef yerel geliştirme veritabanı değil (host: ${host}). ` +
        "Uzak bir geliştirme veritabanı olduğunu doğruladıktan sonra host adını MIGRATE_ALLOWED_HOSTS içine yazın.",
    );
  }

  const database = decodeURIComponent(parsed.pathname.replace(/^\//, ""));
  if (!database) throw new Error("DATABASE_URL içinde veritabanı adı yok.");
  return { host, database };
}

const MIGRATION_LOCK = 413018;

export async function applyMigrations(connectionString, options = {}) {
  const target = assertLocalDevDatabase(connectionString, options);
  const pool = new pg.Pool({ connectionString });
  const client = await pool.connect();
  try {
    await client.query("SELECT pg_advisory_lock($1)", [MIGRATION_LOCK]);
    await client.query(
      `CREATE TABLE IF NOT EXISTS schema_migrations (
         version TEXT PRIMARY KEY,
         applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
       )`,
    );
    const files = (await fs.readdir(migrationsDir)).filter((name) => name.endsWith(".sql")).sort();
    const applied = [];
    for (const file of files) {
      const existing = await client.query("SELECT version FROM schema_migrations WHERE version = $1", [file]);
      if (existing.rowCount > 0) continue;
      const sql = await fs.readFile(path.join(migrationsDir, file), "utf8");
      try {
        await client.query("BEGIN");
        await client.query(sql);
        await client.query("INSERT INTO schema_migrations (version) VALUES ($1)", [file]);
        await client.query("COMMIT");
        applied.push(file);
      } catch (error) {
        try {
          await client.query("ROLLBACK");
        } catch {
          // Keep the migration error.
        }
        throw error;
      }
    }
    return { ...target, applied };
  } finally {
    try {
      await client.query("SELECT pg_advisory_unlock($1)", [MIGRATION_LOCK]);
    } catch {
      // Closing the session releases the lock if unlock itself fails.
    }
    client.release();
    await pool.end();
  }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMain) {
  const url = process.env.DATABASE_URL;
  if (!url || !url.trim()) {
    console.error("DATABASE_URL tanımlı değil. Migration uygulanmadı.");
    process.exit(1);
  }
  applyMigrations(url.trim())
    .then((result) => {
      console.log(`Migration hedefi: host=${result.host} db=${result.database}`);
      console.log(result.applied.length ? `Uygulanan: ${result.applied.join(", ")}` : "Bekleyen migration yok.");
    })
    .catch((error) => {
      console.error(error.message);
      process.exit(1);
    });
}
