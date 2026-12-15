/**
 * Short-lived upload URLs, the same idea as an R2 presigned URL: the token says who may write
 * which file (owner, upload id, index, SHA-256, size, type) until when, signed with HMAC-SHA256.
 * The PUT that carries it needs no session cookie, so the browser can send it straight to the
 * API origin instead of through the web app's proxy.
 */
export interface UploadClaims {
  ownerId: string;
  uploadId: string;
  index: number;
  sha256: string;
  size: number;
  contentType: string;
  /** Expiry, epoch ms. */
  exp: number;
}

// Domain separation: the key is shared with Better Auth, the signed text is not.
const PREFIX = "cts-upload-v1.";

function b64url(bytes: Uint8Array): string {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

function fromB64url(s: string): Uint8Array<ArrayBuffer> {
  const bin = atob(s.replaceAll("-", "+").replaceAll("_", "/"));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

async function hmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

export async function signUploadToken(claims: UploadClaims, secret: string): Promise<string> {
  const payload = b64url(new TextEncoder().encode(JSON.stringify(claims)));
  const sig = await crypto.subtle.sign(
    "HMAC",
    await hmacKey(secret),
    new TextEncoder().encode(PREFIX + payload),
  );
  return `${payload}.${b64url(new Uint8Array(sig))}`;
}

/** The claims of a valid, unexpired token; null otherwise. */
export async function verifyUploadToken(
  token: string,
  secret: string,
  now = Date.now(),
): Promise<UploadClaims | null> {
  const [payload, sig, extra] = token.split(".");
  if (!payload || !sig || extra !== undefined) return null;
  let ok: boolean;
  try {
    ok = await crypto.subtle.verify(
      "HMAC",
      await hmacKey(secret),
      fromB64url(sig),
      new TextEncoder().encode(PREFIX + payload),
    );
  } catch {
    return null;
  }
  if (!ok) return null;
  const claims = JSON.parse(new TextDecoder().decode(fromB64url(payload))) as UploadClaims;
  return claims.exp > now ? claims : null;
}
