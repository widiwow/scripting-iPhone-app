// Verificación de firmas de webhooks. Sin dependencias: se usa en Deno y en las pruebas de Node.
const encoder = new TextEncoder();

export async function hmacSha256Hex(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(message));
  return [...new Uint8Array(signature)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Comparación en tiempo constante. */
export function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export function parseSignatureHeader(header: string | null): { ts: string; v1: string } | null {
  const parts = Object.fromEntries((header ?? '').split(',').map((p) => p.trim().split('=', 2) as [string, string]));
  return parts.ts && parts.v1 ? { ts: parts.ts, v1: parts.v1 } : null;
}

/** Sandbox: firma `${ts}.${cuerpo}`, válida durante cinco minutos. */
export async function verifySandboxSignature(secret: string, header: string | null, body: string, now = Date.now()): Promise<boolean> {
  const sig = parseSignatureHeader(header);
  if (!secret || !sig || !(Math.abs(now / 1000 - Number(sig.ts)) <= 300)) return false; // NaN también se rechaza
  return safeEqual(sig.v1, await hmacSha256Hex(secret, `${sig.ts}.${body}`));
}

/** Mercado Pago: manifiesto `id:…;request-id:…;ts:…;`, omitiendo los valores ausentes. */
export async function verifyMercadoPagoSignature(
  secret: string, header: string | null, requestId: string | null, dataId: string | null,
): Promise<boolean> {
  const sig = parseSignatureHeader(header);
  if (!secret || !sig) return false;
  const manifest = [dataId && `id:${dataId.toLowerCase()};`, requestId && `request-id:${requestId};`, `ts:${sig.ts};`].filter(Boolean).join('');
  return safeEqual(sig.v1, await hmacSha256Hex(secret, manifest));
}
