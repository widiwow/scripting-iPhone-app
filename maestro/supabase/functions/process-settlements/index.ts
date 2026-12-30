// Ejecuta liberaciones y reembolsos pendientes. Es seguro llamarla varias veces.
import { isCron, json, PublicError, rest, rpc, serve, userAuth } from '../_shared/http.ts';
import { providers, type Provider, type Settlement } from '../_shared/providers.ts';

serve(async (req) => {
  const { booking_id = null } = await req.json().catch(() => ({}));
  if (!isCron(req)) {
    // Un participante o administrador solo puede impulsar una contratación que RLS le permite ver.
    if (!booking_id) throw new PublicError('Falta la contratación.');
    const rows = await rest(`bookings?id=eq.${encodeURIComponent(booking_id)}&select=id`, { as: userAuth(req) });
    if (rows.length === 0) throw new PublicError('Contratación no encontrada.', 404);
  }
  const tasks: (Settlement & { provider: Provider })[] = await rpc('claim_settlements', { p_booking: booking_id });
  const results = [];
  for (const task of tasks) {
    const r = await providers[task.provider].settle(task);
    await rpc('finish_settlement', { p_kind: task.kind, p_id: task.id, p_status: r.status, p_ref: r.ref ?? null, p_error: r.error ?? null });
    results.push({ kind: task.kind, status: r.status });
  }
  return json({ results });
});
