export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  process.once("SIGTERM", () => {
    const file = "./lib/shutdown.js";
    import(file)
      .then((mod) => mod.shutdown())
      .catch(() => {
        // The platform still ends the process after the grace period.
      });
  });
}
