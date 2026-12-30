import { json, PublicError, rest, rpc, serve, userAuth } from '../_shared/http.ts';
import { providers, type Provider } from '../_shared/providers.ts';

serve(async (req) => {
  const auth = userAuth(req);
  const { booking_id, idempotency_key } = await req.json();
  if (!booking_id || !idempotency_key) throw new PublicError('Faltan datos.');
  // El monto sale de la contratación guardada; nunca de la app.
  const payment = await rpc('create_payment', { p_booking: booking_id, p_idempotency_key: idempotency_key }, auth);
  if (payment.checkout_url) return json({ payment_id: payment.id, provider: payment.provider, checkout_url: payment.checkout_url });
  const [booking] = await rest(`bookings?id=eq.${payment.booking_id}&select=code,service_name`);
  const checkout_url = await providers[payment.provider as Provider].createCheckout({
    id: payment.id, amount: payment.amount, title: `${booking.service_name} · ${booking.code}`, bookingId: payment.booking_id, key: payment.idempotency_key,
  });
  await rest(`payments?id=eq.${payment.id}&status=eq.created`, { method: 'PATCH', body: JSON.stringify({ status: 'pending', checkout_url }) });
  return json({ payment_id: payment.id, provider: payment.provider, checkout_url });
});
