import { closeCache } from "./cache.js";
import { closePool } from "./db.js";

export async function shutdown() {
  await Promise.allSettled([closeCache(), closePool()]);
}
