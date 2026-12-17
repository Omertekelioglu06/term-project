import { checkDatabase } from "./db.js";

export function livenessPayload() {
  return { status: "ok", check: "liveness" };
}

export async function readinessPayload() {
  await checkDatabase();
  return { status: "ok", check: "readiness" };
}
