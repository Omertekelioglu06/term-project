import { createClient } from "redis";

export const CACHE_TTL_SECONDS = 30;
const COMMAND_TIMEOUT_MS = 300;

let client;
let connecting;

function redisUrl() {
  const value = process.env.REDIS_URL;
  return value && String(value).trim() ? String(value).trim() : "";
}

export function projectSummaryKey(projectId) {
  return `takip:project:${projectId}:summary`;
}

export function sprintBoardKey(sprintId) {
  return `takip:sprint:${sprintId}:board`;
}

async function dropClient() {
  const current = client;
  client = undefined;
  connecting = undefined;
  if (!current) return;
  try {
    if (current.isOpen) await current.disconnect();
  } catch {
    // A broken cache client must not surface to the request.
  }
}

async function getClient() {
  if (!redisUrl()) return null;
  if (client?.isOpen) return client;
  if (connecting) return connecting;
  const next = createClient({
    url: redisUrl(),
    socket: { connectTimeout: COMMAND_TIMEOUT_MS, reconnectStrategy: false },
    disableOfflineQueue: true,
  });
  next.on("error", () => {
    // The next command reports the failure and the caller uses PostgreSQL.
  });
  connecting = next
    .connect()
    .then(() => {
      client = next;
      connecting = undefined;
      return client;
    })
    .catch(async () => {
      connecting = undefined;
      try {
        await next.disconnect();
      } catch {
        // Already closed.
      }
      return null;
    });
  return connecting;
}

async function run(operation) {
  const redis = await getClient();
  if (!redis) return null;
  let timer;
  try {
    return await Promise.race([
      operation(redis),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error("redis timeout")), COMMAND_TIMEOUT_MS);
      }),
    ]);
  } catch {
    await dropClient();
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function readCache(key) {
  const raw = await run((redis) => redis.get(key));
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export async function writeCache(key, value) {
  await run((redis) => redis.set(key, JSON.stringify(value), { EX: CACHE_TTL_SECONDS }));
}

export async function invalidateCache(keys) {
  const unique = [...new Set(keys.filter(Boolean))];
  if (unique.length === 0) return;
  await run((redis) => redis.del(unique));
}

export async function readThrough(key, loader) {
  const cached = await readCache(key);
  if (cached !== null) return cached;
  const value = await loader();
  await writeCache(key, value);
  return value;
}

export async function closeCache() {
  await dropClient();
}
