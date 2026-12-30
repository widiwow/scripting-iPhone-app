import { randomUUID } from 'node:crypto';
import { beforeAll, describe, expect, it } from 'vitest';
import { actor, advance, booking, env, fails, fn, ok, pay, publishedPro, quote, request, service, statusOf, webhook, work, day, type Actor } from './helpers';

let client: Actor, pro: Actor, pro2: Actor, admin: Actor;
beforeAll(async () => { [client, pro, pro2, admin] = await Promise.all([actor('client', 'Cliente'), publishedPro(), publishedPro(), actor('admin')]); });
const row = (t: string, k: string, v: string) => ok(service.from(t).select().eq(k, v).single()) as Promise<any>;
const review = (a: Actor, id: string) => a.db.rpc('create_review', { p_booking: id, p_quality: 5, p_punctuality: 4, p_communication: 5, p_value: 4, p_comment: 'Bien' });

describe('presupuestos', () => {
  it('permite cambios, versiones y comparar; al aceptar uno se cierran los demás', async () => {
    const rid = await request(client, null);
    await service.from('request_recipients').upsert([{ request_id: rid, professional_id: pro.id }, { request_id: rid, professional_id: pro2.id }], { ignoreDuplicates: true });
    const q1 = await ok(quote(pro, rid));
    const q2 = await ok(quote(pro2, rid, { p_labor: 70000 }));
    await fails(client.db.rpc('reject_quotation', { p_quotation: q1, p_request_changes: true }), /qué cambios/);
    await ok(client.db.rpc('reject_quotation', { p_quotation: q1, p_request_changes: true, p_note: 'Sin materiales' }));
    await fails(client.db.rpc('accept_quotation', { p_quotation: q1 }), /disponible/);
    const q1b = await ok(quote(pro, rid, { p_materials: 0 }));
    expect(await row('quotations', 'id', q1b)).toMatchObject({ version: 2, total: 80000 });
    expect((await row('quotations', 'id', q1)).status).toBe('superseded');
    // Dos aceptaciones simultáneas: solo una contratación.
    const res = await Promise.all([q1b, q2].map((q) => client.db.rpc('accept_quotation', { p_quotation: q })));
    expect(res.filter((r) => !r.error)).toHaveLength(1);
    expect(await ok(service.from('bookings').select().eq('request_id', rid))).toHaveLength(1);
    expect((await ok(service.from('quotations').select('status').eq('request_id', rid))).map((q) => q.status).sort()).toEqual(['accepted', 'rejected', 'superseded']);
  });
  it('rechaza montos, fechas y presupuestos vencidos', async () => {
    const rid = await request(client, pro);
    await fails(quote(pro, rid, { p_labor: -5 }), /check/);
    await fails(quote(pro, rid, { p_date: day(-3) }), /pasado/);
    const q = await ok(quote(pro, rid));
    await service.from('quotations').update({ valid_until: day(-2) }).eq('id', q);
    await fails(client.db.rpc('accept_quotation', { p_quotation: q }), /vencido/);
  });
});

describe('contratación y pago', () => {
  it('flujo completo: estados, comisión, liberación única, historial y reseña única', async () => {
    const id = await booking(client, pro);
    const b = await row('bookings', 'id', id);
    expect(b).toMatchObject({ status: 'payment_pending', total: 100000, commission: 10000, professional_net: 90000 });
    expect(b.code).toMatch(/^MAE-\d{6}$/); expect(b.terms.labor).toBe(80000);
    await fails(advance(pro, id, 'schedule'), /no permitido/); // sin pago no hay trabajo
    const paymentId = await pay(client, id);
    await fails(advance(client, id, 'approve'), /no permitido/);
    await fails(advance(client, id, 'schedule'), /no permitido/);
    await fails(review(client, id), /finalizado/);
    await work(pro, id);
    await fails(advance(pro, id, 'approve'), /no permitido/); // el profesional no aprueba su propio trabajo
    await ok(advance(client, id, 'approve'));
    await fails(advance(client, id, 'approve'), /no permitido/);
    // Liberación concurrente: se ejecuta una sola vez.
    await Promise.all([fn(client, 'process-settlements', { booking_id: id }), fn(pro, 'process-settlements', { booking_id: id }), fn(client, 'process-settlements', { booking_id: id })]);
    expect(await statusOf(id)).toBe('released');
    const payouts = await ok(service.from('payouts').select().eq('booking_id', id));
    expect(payouts).toHaveLength(1); expect(payouts[0]).toMatchObject({ net: 90000, commission: 10000, status: 'completed', payment_id: paymentId });
    expect(await ok(service.rpc('finish_settlement', { p_kind: 'payout', p_id: payouts[0].id, p_status: 'completed' }))).toBe('ignored');
    const events = await ok(client.db.from('booking_events').select('to_status').eq('booking_id', id).order('id'));
    expect(events.map((e) => e.to_status)).toEqual(['payment_pending', 'payment_confirmed', 'scheduled', 'en_route', 'in_progress', 'work_finished', 'pending_approval', 'release_pending', 'released']);
    await fails(review(await actor('client'), id), /no encontrada/);
    await ok(review(client, id));
    await fails(review(client, id), /Ya evaluaste/);
    expect(await row('professional_profiles', 'user_id', pro.id)).toMatchObject({ rating_avg: 4.5, rating_count: 1 });
  });
  it('un reintento de pago reutiliza la misma orden', async () => {
    const id = await booking(client, pro);
    const [a, b] = await Promise.all([1, 2].map(() => fn(client, 'create-payment', { booking_id: id, idempotency_key: randomUUID() })));
    expect(a!.body.payment_id).toBe(b!.body.payment_id);
    expect((await fn(pro, 'create-payment', { booking_id: id, idempotency_key: randomUUID() })).status).toBeGreaterThanOrEqual(400);
  });
  it('un pago rechazado permite reintentar', async () => {
    const id = await booking(client, pro);
    const p = await fn(client, 'create-payment', { booking_id: id, idempotency_key: randomUUID() });
    await fn(client, 'sandbox-checkout', { payment_id: p.body.payment_id, outcome: 'rejected' });
    expect(await statusOf(id)).toBe('payment_pending');
    expect(await pay(client, id)).not.toBe(p.body.payment_id);
  });
});

describe('webhook', () => {
  it('rechaza firmas falsas o antiguas, ignora duplicados y detecta montos alterados', async () => {
    const id = await booking(client, pro);
    const p = await fn(client, 'create-payment', { booking_id: id, idempotency_key: randomUUID() });
    const ev = { event_id: randomUUID(), payment_id: p.body.payment_id, external_id: `x-${randomUUID()}`, status: 'approved', amount: 100000, currency: 'CLP' };
    expect((await webhook(ev, { secret: 'falso' })).status).toBe(401);
    expect((await webhook(ev, { ts: Math.floor(Date.now() / 1000) - 3600 })).status).toBe(401);
    expect((await fetch(`${env.url}/functions/v1/payment-webhook?provider=sandbox`, { method: 'POST', body: JSON.stringify(ev) })).status).toBe(401);
    expect((await fetch(`${env.url}/functions/v1/payment-webhook?provider=mercadopago&data.id=1`, { method: 'POST', body: '{}' })).status).toBe(401);
    expect(await statusOf(id)).toBe('payment_pending');
    const res = await Promise.all([webhook(ev), webhook(ev), webhook(ev)]);
    expect(res.map((r) => r.body.result).sort()).toEqual(['applied', 'duplicate', 'duplicate']);
    expect((await webhook({ ...ev, event_id: randomUUID(), status: 'rejected' })).body.result).toBe('ignored_final_state');
    expect(await statusOf(id)).toBe('payment_confirmed');

    const id2 = await booking(client, pro);
    const p2 = await fn(client, 'create-payment', { booking_id: id2, idempotency_key: randomUUID() });
    expect((await webhook({ ...ev, event_id: randomUUID(), payment_id: p2.body.payment_id, external_id: randomUUID(), amount: 1000 })).body.result).toBe('amount_mismatch');
    expect(await statusOf(id2)).toBe('payment_pending');
  });
  it('un pago que llega tras cancelar se reembolsa solo', async () => {
    const id = await booking(client, pro);
    const p = await fn(client, 'create-payment', { booking_id: id, idempotency_key: randomUUID() });
    await ok(advance(client, id, 'cancel', 'Me arrepentí'));
    const r = await webhook({ event_id: randomUUID(), payment_id: p.body.payment_id, external_id: randomUUID(), status: 'approved', amount: 100000, currency: 'CLP' });
    expect(r.body.result).toBe('auto_refund');
    await fn(client, 'process-settlements', { booking_id: id });
    expect(await row('refunds', 'booking_id', id)).toMatchObject({ amount: 100000, status: 'completed' });
    expect(await statusOf(id)).toBe('cancelled');
  });
});

describe('cancelaciones y disputas', () => {
  it('cancelar un trabajo pagado reembolsa el total', async () => {
    const id = await booking(client, pro);
    await pay(client, id);
    await fails(advance(client, id, 'cancel'), /motivo/);
    await ok(advance(client, id, 'cancel', 'Cambio de planes'));
    await fn(client, 'process-settlements', { booking_id: id });
    expect(await statusOf(id)).toBe('refunded');
    expect((await row('payments', 'booking_id', id))).toMatchObject({ status: 'refunded', refunded_amount: 100000 });
  });
  it('disputa: detiene el pago, solo resuelve administración y divide montos y comisión', async () => {
    const id = await booking(client, pro);
    await pay(client, id); await work(pro, id);
    const did = await ok(client.db.rpc('open_dispute', { p_booking: id, p_reason: 'poor_quality', p_description: 'El muro quedó con manchas visibles.' }));
    await fails(advance(client, id, 'approve'), /no permitido/);
    await fails(client.db.rpc('admin_resolve_dispute', { p_dispute: did, p_resolution: 'full_refund', p_note: 'yo mismo resuelvo' }), /permiso/);
    await fails(admin.db.rpc('admin_resolve_dispute', { p_dispute: did, p_resolution: 'partial_refund', p_note: 'Monto excesivo', p_refund: 100000 }), /menor que el total/);
    await ok(admin.db.rpc('admin_resolve_dispute', { p_dispute: did, p_resolution: 'partial_refund', p_note: 'Falla parcial acreditada', p_refund: 40000 }));
    await fails(admin.db.rpc('admin_resolve_dispute', { p_dispute: did, p_resolution: 'release', p_note: 'Segunda resolución' }), /ya fue resuelta/);
    await fn(admin, 'process-settlements', { booking_id: id });
    expect(await row('refunds', 'booking_id', id)).toMatchObject({ amount: 40000, status: 'completed' });
    expect(await row('payouts', 'booking_id', id)).toMatchObject({ gross: 60000, commission: 6000, net: 54000, status: 'completed' });
    expect(await statusOf(id)).toBe('released');
  });
  it('disputa con reembolso total', async () => {
    const id = await booking(client, pro);
    await pay(client, id); await ok(advance(pro, id, 'schedule'));
    const did = await ok(client.db.rpc('open_dispute', { p_booking: id, p_reason: 'no_show', p_description: 'El profesional no llegó a la visita.' }));
    await ok(admin.db.rpc('admin_resolve_dispute', { p_dispute: did, p_resolution: 'full_refund', p_note: 'Inasistencia confirmada' }));
    await fn(admin, 'process-settlements', { booking_id: id });
    expect(await statusOf(id)).toBe('refunded');
    expect(await ok(service.from('payouts').select().eq('booking_id', id))).toHaveLength(0);
  });
});

it('chat: tiempo real, lectura y notificación', async () => {
  const conv = await ok(client.db.rpc('start_conversation', { p_professional: pro2.id }));
  expect(await ok(client.db.rpc('start_conversation', { p_professional: pro2.id }))).toBe(conv);
  const { data } = await pro2.db.auth.getSession();
  await pro2.db.realtime.setAuth(data.session!.access_token);
  let got: any = null;
  const ch = pro2.db.channel('t').on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `conversation_id=eq.${conv}` }, (p) => { got = p.new; });
  await new Promise<void>((res, rej) => ch.subscribe((s, e) => (s === 'SUBSCRIBED' ? res() : s === 'CHANNEL_ERROR' ? rej(e) : null)));
  for (let i = 0; i < 12 && !got; i++) { // la suscripción a Postgres puede tardar un instante en activarse
    await ok(client.db.rpc('send_message', { p_conversation: conv, p_body: 'Hola' }));
    await new Promise((r) => setTimeout(r, 1000));
  }
  expect(got?.body).toBe('Hola');
  expect((await ok(pro2.db.rpc('unread_counts')) as any[])[0].unread).toBeGreaterThan(0);
  await ok(pro2.db.rpc('mark_conversation_read', { p_conversation: conv }));
  expect(await ok(pro2.db.rpc('unread_counts'))).toHaveLength(0);
  expect((await ok(client.db.from('messages').select('read_at').eq('conversation_id', conv))).every((m) => m.read_at)).toBe(true);
  await pro2.db.removeAllChannels();
});

it('moderación: ocultar una reseña recalcula la calificación', async () => {
  const p = await publishedPro();
  const id = await booking(client, p);
  await pay(client, id); await work(p, id); await ok(advance(client, id, 'approve'));
  const r = await ok(review(client, id));
  await ok(p.db.rpc('report_review', { p_review: r, p_reason: 'No corresponde' }));
  await ok(admin.db.rpc('admin_moderate_review', { p_review: r, p_visibility: 'hidden', p_reason: 'Infringe normas' }));
  expect((await row('professional_profiles', 'user_id', p.id)).rating_count).toBe(0);
  expect(await ok(p.db.from('reviews').select().eq('id', r))).toHaveLength(0);
});
