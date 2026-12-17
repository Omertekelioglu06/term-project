const encoder = new TextEncoder();

export const sessionCookieName = "takip_session";
export const sessionMaxAge = 60 * 60 * 12;

function bytesToBase64Url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/g, "");
}

function base64UrlToBytes(value) {
  const padded = value + "=".repeat((4 - (value.length % 4)) % 4);
  const binary = atob(padded.replaceAll("-", "+").replaceAll("_", "/"));
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

async function hmac(secret, value) {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(value));
  return new Uint8Array(signature);
}

function fixedEqual(left, right) {
  const size = Math.max(left.length, right.length);
  let difference = left.length === right.length ? 0 : 1;
  for (let index = 0; index < size; index += 1) {
    difference |= (left[index] ?? 0) ^ (right[index] ?? 0);
  }
  return difference === 0;
}

function sessionSecret() {
  return process.env.SESSION_SECRET?.trim() ?? "";
}

export function credentialsMatch(username, password) {
  const expectedUser = process.env.AUTH_USERNAME ?? "";
  const expectedPassword = process.env.AUTH_PASSWORD ?? "";
  if (!expectedUser || !expectedPassword) return false;
  const userBytes = encoder.encode(String(username ?? ""));
  const passBytes = encoder.encode(String(password ?? ""));
  return fixedEqual(userBytes, encoder.encode(expectedUser)) && fixedEqual(passBytes, encoder.encode(expectedPassword));
}

export async function createSession(username) {
  const secret = sessionSecret();
  if (!secret) throw new Error("SESSION_SECRET tanımlı değil.");
  const payload = JSON.stringify({
    u: username,
    exp: Math.floor(Date.now() / 1000) + sessionMaxAge,
  });
  const signature = await hmac(secret, payload);
  return `${bytesToBase64Url(encoder.encode(payload))}.${bytesToBase64Url(signature)}`;
}

export async function verifySession(token) {
  const secret = sessionSecret();
  if (!secret || !token || !token.includes(".")) return false;
  const [encodedPayload, encodedSignature] = token.split(".");
  if (!encodedPayload || !encodedSignature) return false;
  try {
    const payloadBytes = base64UrlToBytes(encodedPayload);
    const payload = new TextDecoder().decode(payloadBytes);
    const expected = await hmac(secret, payload);
    if (!fixedEqual(expected, base64UrlToBytes(encodedSignature))) return false;
    const parsed = JSON.parse(payload);
    return Number.isFinite(parsed.exp) && parsed.exp > Math.floor(Date.now() / 1000);
  } catch {
    return false;
  }
}
