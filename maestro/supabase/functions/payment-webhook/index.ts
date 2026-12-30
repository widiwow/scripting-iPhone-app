import { json, PublicError, rpc, serve } from '../_shared/http.ts';
import { providers, type Provider } from '../_shared/providers.ts';

serve(async (req) => {
  const name = new URL(req.url).searchParams.get('provider') as Provider;
  const provider = Object.hasOwn(providers, name ?? '') ? providers[name] : null;
  if (!provider) throw new PublicError('Proveedor desconocido.', 404);
  const event = await provider.parseWebhook(req, await req.text());
  if (!event) return json({ result: 'ignored' });
  const result = await rpc('apply_payment_event', {
    p_provider: name, p_event_id: event.eventId, p_payment: event.paymentId, p_external_id: event.externalId,
    p_status: event.status, p_amount: Math.round(event.amount), p_currency: event.currency, p_payload: event.payload,
  });
  return json({ result });
});
