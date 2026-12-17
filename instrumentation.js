export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.MIGRATE_ON_START === "true" && process.env.DATABASE_URL) {
    const { applyMigrations } = await import("./scripts/migrate.js");
    await applyMigrations(process.env.DATABASE_URL.trim(), { allowRemote: true });
  }
  const { shutdown } = await import("./lib/shutdown.js");
  process.once("SIGTERM", () => {
    shutdown().catch(() => {
      // The platform still ends the process after the grace period.
    });
  });
}
