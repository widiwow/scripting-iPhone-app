// Hace de "proveedor" en desarrollo: emite un evento firmado hacia el mismo webhook que usará el real.
import { functionUrl, json, PublicError, rest, serve, userAuth } from '../_shared/http.ts';
import { sandboxEnabled } from '../_shared/providers.ts';
import { hmacSha256Hex } from '../_shared/signature.ts';

serve(async (req) => {
  if (!sandboxEnabled()) throw new PublicError('Los pagos de prueba están desactivados.', 403);
  const auth = userAuth(req);
  const { payment_id, outcome } = await req.json();
  if (!['approved', 'rejected'].includes(outcome)) throw new PublicError('Resultado no válido.');
  // Con el token del usuario, RLS garantiza que solo el pagador encuentra el pago.
  const [payment] = await rest(`payments?id=eq.${encodeURIComponent(payment_id)}&provider=eq.sandbox&select=id,amount,currency`, { as: auth });
  if (!payment) throw new PublicError('Pago no encontrado.', 404);
  const body = JSON.stringify({
    event_id: `sbx_evt_${crypto.randomUUID()}`, payment_id: payment.id, external_id: `sbx_${payment.id}`,
    status: outcome, amount: payment.amount, currency: payment.currency,
  });
  const ts = Math.floor(Date.now() / 1000);
  const v1 = await hmacSha256Hex(Deno.env.get('SANDBOX_WEBHOOK_SECRET') ?? '', `${ts}.${body}`);
  const res = await fetch(functionUrl('payment-webhook') + '?provider=sandbox', {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'x-signature': `ts=${ts},v1=${v1}` }, body,
  });
  if (!res.ok) throw new PublicError('El pago de prueba no se pudo procesar.', 502);
  return json(await res.json());
});
