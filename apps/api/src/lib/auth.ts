export const AUTH_COOKIE_NAME = "auth_token";
export const SESSION_MAX_AGE_SECONDS = 60 * 24 * 60 * 60; // 60 days

const PBKDF2_ITERATIONS = 100_000; // Cloudflare Workers Web Crypto max supported iterations
const PBKDF2_HASH = "SHA-256";
const encoder = new TextEncoder();

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function fromHex(hex: string): Uint8Array<ArrayBuffer> | null {
  if (hex.length % 2 !== 0 || !/^[0-9a-f]+$/i.test(hex)) return null;
  const bytes = new Uint8Array(new ArrayBuffer(hex.length / 2));
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = parseInt(hex.slice(i, i + 2), 16);
  }
  return bytes;
}

function timingSafeEqualBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.byteLength !== b.byteLength) return false;
  const subtle = crypto.subtle as SubtleCrypto & {
    timingSafeEqual?: (a: ArrayBufferView, b: ArrayBufferView) => boolean;
  };
  if (typeof subtle.timingSafeEqual === "function") {
    return subtle.timingSafeEqual(a, b);
  }
  let diff = 0;
  for (let i = 0; i < a.byteLength; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

async function derivePbkdf2(password: string, salt: Uint8Array<ArrayBuffer>): Promise<Uint8Array<ArrayBuffer>> {
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      hash: PBKDF2_HASH,
      salt,
      iterations: PBKDF2_ITERATIONS,
    },
    keyMaterial,
    256
  );
  return new Uint8Array(derivedBits);
}

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const derived = await derivePbkdf2(password, salt);
  return `pbkdf2:${toHex(salt)}:${toHex(derived)}`;
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  try {
    const parts = storedHash.split(":");
    if (parts.length !== 3 || parts[0] !== "pbkdf2") return false;
    const salt = fromHex(parts[1]);
    const expected = fromHex(parts[2]);
    if (!salt || !expected) return false;

    const derived = await derivePbkdf2(password, salt);
    return timingSafeEqualBytes(derived, expected);
  } catch {
    return false;
  }
}

async function importHmacKey(secret: string, usages: ("sign" | "verify")[]): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    usages
  );
}

export async function signToken(userId: string, secret: string): Promise<string> {
  const data = `${userId}.${Date.now()}`;
  const key = await importHmacKey(secret, ["sign"]);
  const sigBuffer = await crypto.subtle.sign("HMAC", key, encoder.encode(data));
  return `${data}.${toHex(new Uint8Array(sigBuffer))}`;
}

export async function verifyToken(token: string, secret: string): Promise<string | null> {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const [userId, timestampStr, signatureHex] = parts;
    const sigBytes = fromHex(signatureHex);
    if (!sigBytes) return null;

    const data = `${userId}.${timestampStr}`;
    const key = await importHmacKey(secret, ["verify"]);
    const isValid = await crypto.subtle.verify("HMAC", key, sigBytes, encoder.encode(data));
    if (!isValid) return null;

    const timestamp = parseInt(timestampStr, 10);
    if (Number.isNaN(timestamp) || Date.now() - timestamp > SESSION_MAX_AGE_SECONDS * 1000) {
      return null;
    }
    return userId;
  } catch {
    return null;
  }
}
