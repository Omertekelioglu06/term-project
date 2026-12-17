export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  process.once("SIGTERM", () => {
    import(/* webpackIgnore: true */ "./lib/shutdown.js")
      .then((mod) => mod.shutdown())
      .catch(() => {
        // The platform still ends the process after the grace period.
      });
  });
}
