let cachedKey: CryptoKey | null = null;

async function getKey(): Promise<CryptoKey> {
  if (cachedKey) return cachedKey;
  const secret = new TextEncoder().encode(process.env.ADMIN_SECRET || "");
  cachedKey = await crypto.subtle.importKey(
    "raw", secret,
    { name: "HMAC", hash: "SHA-256" },
    false, ["sign", "verify"]
  );
  return cachedKey;
}

export async function createToken(email: string): Promise<string> {
  const payload = `${email}:${Date.now()}`;
  const sig = await crypto.subtle.sign("HMAC", await getKey(), new TextEncoder().encode(payload));
  const sigB64 = btoa(String.fromCharCode(...new Uint8Array(sig)));
  return btoa(payload) + "." + sigB64;
}

export async function verifyToken(token: string): Promise<string | null> {
  try {
    const [payloadB64, sigB64] = token.split(".");
    if (!payloadB64 || !sigB64) return null;
    const payload = atob(payloadB64);
    const sig = Uint8Array.from(atob(sigB64), (c) => c.charCodeAt(0));
    const valid = await crypto.subtle.verify(
      "HMAC", await getKey(), sig, new TextEncoder().encode(payload)
    );
    return valid ? payload.split(":")[0] : null;
  } catch {
    return null;
  }
}
