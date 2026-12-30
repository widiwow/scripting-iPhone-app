import { beforeAll, describe, expect, it } from 'vitest';
import { actor, anon, advance, booking, fails, ok, pay, publishedPro, quote, request, service, upload, type Actor } from './helpers';

let ana: Actor, eva: Actor, pro: Actor, rival: Actor, admin: Actor, bid: string, rid: string;
beforeAll(async () => {
  [ana, eva, pro, rival, admin] = await Promise.all([actor('client', 'Ana'), actor('client', 'Eva'), publishedPro(), publishedPro(), actor('admin')]);
  bid = await booking(ana, pro);
  rid = (await ok(service.from('bookings').select('request_id').eq('id', bid).single())).request_id;
});
const none = async (p: PromiseLike<{ data: unknown[] | null; error: unknown }>) => expect((await p).data ?? []).toHaveLength(0);

describe('aislamiento entre usuarios', () => {
  it('un cliente no lee ni modifica datos de otro', async () => {
    await none(eva.db.from('users').select().eq('id', ana.id));
    await none(eva.db.from('users').update({ first_name: 'Hack' }).eq('id', ana.id).select());
    await none(eva.db.from('service_requests').select().eq('id', rid));
    await none(eva.db.from('bookings').select().eq('id', bid));
    await fails(eva.db.rpc('cancel_request', { p_request: rid }), /no se puede/);
  });
  it('un profesional no accede a contrataciones, presupuestos ni conversaciones ajenas', async () => {
    for (const t of ['bookings', 'booking_events', 'quotations', 'payments', 'request_addresses', 'conversations', 'messages']) {
      const key = { bookings: 'id', booking_events: 'booking_id', quotations: 'request_id', payments: 'booking_id', request_addresses: 'request_id', conversations: 'booking_id' }[t];
      if (key) await none(rival.db.from(t).select().eq(key, key === 'request_id' ? rid : bid));
      else await none(rival.db.from(t).select());
    }
    await fails(advance(rival, bid, 'schedule'), /no encontrada/);
    const conv = await ok(service.from('conversations').select('id').eq('booking_id', bid).single());
    await fails(rival.db.rpc('send_message', { p_conversation: conv.id, p_body: 'hola' }), /no encontrada/);
  });
  it('sin sesión solo se ve el catálogo', async () => {
    expect((await anon().from('categories').select()).data!.length).toBe(15);
    for (const t of ['users', 'professional_profiles', 'bookings', 'reviews']) expect((await anon().from(t).select()).error).not.toBeNull();
    expect((await anon().rpc('search_professionals', {})).error).not.toBeNull();
  });
  it('el perfil público no revela datos sensibles', async () => {
    const p = await ok(eva.db.from('professional_profiles').select('*').eq('user_id', pro.id).single());
    expect(Object.keys(p).join()).not.toMatch(/email|phone|rut|address/);
    await none(eva.db.from('identity_verifications').select().eq('user_id', pro.id));
    await none(eva.db.from('professional_certifications').select().eq('professional_id', pro.id));
  });
  it('la dirección exacta se comparte solo con el pago confirmado', async () => {
    await none(pro.db.from('request_addresses').select().eq('request_id', rid));
    await pay(ana, bid);
    expect((await ok(pro.db.from('request_addresses').select().eq('request_id', rid).single())).address_line).toBe('Calle Secreta 123');
  });
});

describe('escalada de privilegios', () => {
  it('nadie se asigna rol, verificación ni reputación', async () => {
    expect((await ana.db.from('users').update({ role: 'admin' }).eq('id', ana.id)).error).not.toBeNull();
    expect((await ana.db.from('users').update({ phone_verified_at: new Date().toISOString() }).eq('id', ana.id)).error).not.toBeNull();
    for (const patch of [{ identity_verified: true }, { verification_level: 5 }, { rating_avg: 5 }, { completed_jobs: 99 }, { is_demo: false }]) {
      expect((await pro.db.from('professional_profiles').update(patch).eq('user_id', pro.id)).error).not.toBeNull();
    }
  });
  it('un profesional no aprueba su propia certificación', async () => {
    const path = await upload(pro, 'documents');
    const id = await ok(pro.db.rpc('submit_certification', { p_code: 'general', p_title: 'Técnico', p_issuer: 'CFT', p_identifier: 'A-1', p_expires: null, p_document: path }));
    await fails(pro.db.rpc('admin_review_certification', { p_id: id, p_approve: true }), /permiso/);
    expect((await pro.db.from('professional_certifications').update({ status: 'approved' }).eq('id', id)).error).not.toBeNull();
    expect((await ok(eva.db.rpc('public_certifications', { p_professional: pro.id })) as unknown[])).toHaveLength(0);
    await ok(admin.db.rpc('admin_review_certification', { p_id: id, p_approve: true }));
    const [c] = await ok(eva.db.rpc('public_certifications', { p_professional: pro.id })) as any[];
    expect(c).toMatchObject({ title: 'Técnico' }); expect(c.identifier).toBeUndefined();
  });
  it('identidad y competencias se verifican por separado; RUT inválido se rechaza', async () => {
    const [a, b, c] = await Promise.all([upload(rival, 'documents'), upload(rival, 'documents'), upload(rival, 'documents')]);
    const files = { p_front: a, p_back: b, p_selfie: c };
    await fails(rival.db.rpc('submit_identity', { p_rut: '12345678-9', ...files }), /RUT/);
    await service.from('identity_verifications').delete().eq('rut', '12345678-5');
    const id = await ok(rival.db.rpc('submit_identity', { p_rut: '12345678-5', ...files }));
    const level = async () => ok(service.from('professional_profiles').select('verification_level,identity_verified,certification_verified').eq('user_id', rival.id).single());
    expect(await level()).toEqual({ verification_level: 2, identity_verified: false, certification_verified: false });
    await ok(admin.db.rpc('admin_review_identity', { p_id: id, p_approve: true }));
    expect(await level()).toEqual({ verification_level: 3, identity_verified: true, certification_verified: false });
  });
  it('las funciones administrativas exigen el rol y quedan auditadas', async () => {
    await fails(ana.db.rpc('admin_stats'), /permiso/);
    await fails(ana.db.rpc('admin_update_settings', { p_rate: 0, p_fixed: 0, p_provider: 'sandbox' }), /permiso/);
    await none(ana.db.from('admin_audit_logs').select());
    const cur = await ok(admin.db.from('platform_settings').select().single());
    await ok(admin.db.rpc('admin_update_settings', { p_rate: cur.commission_rate, p_fixed: cur.commission_fixed, p_provider: cur.payment_provider }));
    const log = await ok(admin.db.from('admin_audit_logs').select().eq('admin_id', admin.id));
    expect(log.map((l) => l.action)).toContain('settings.update');
    expect((await service.from('admin_audit_logs').delete().eq('admin_id', admin.id)).error).not.toBeNull(); // inmutable
  });
  it('las funciones financieras no son invocables desde la app', async () => {
    for (const [f, a] of [['apply_payment_event', { p_provider: 'sandbox', p_event_id: 'x', p_payment: bid, p_external_id: 'x', p_status: 'approved', p_amount: 1, p_currency: 'CLP' }],
      ['claim_settlements', {}], ['finish_settlement', { p_kind: 'payout', p_id: bid, p_status: 'completed' }], ['move_booking', { p_booking: bid, p_to: 'released', p_kind: 'system' }],
      ['notify_user', { p_user: eva.id, p_type: 'x', p_title: 'x', p_body: 'x' }]] as const) {
      expect((await ana.db.rpc(f, a)).error?.message, f).toMatch(/permission denied|Could not find/);
    }
    expect((await ana.db.from('bookings').update({ status: 'released' }).eq('id', bid)).error).not.toBeNull();
    expect((await ana.db.from('payments').insert({ booking_id: bid, payer_id: ana.id, provider: 'sandbox', amount: 1, idempotency_key: '12345678' })).error).not.toBeNull();
  });
});

describe('archivos', () => {
  it('respeta carpeta propia, tipo de archivo y visibilidad', async () => {
    expect((await eva.db.storage.from('requests').upload(`${ana.id}/x.png`, Buffer.from('x'), { contentType: 'image/png' })).error).not.toBeNull();
    expect((await eva.db.storage.from('requests').upload(`${eva.id}/x.html`, Buffer.from('x'), { contentType: 'text/html' })).error).not.toBeNull();
    const doc = await upload(pro, 'documents');
    expect((await eva.db.storage.from('documents').download(doc)).error).not.toBeNull();
    expect((await admin.db.storage.from('documents').download(doc)).error).toBeNull();
    const photo = await upload(ana, 'requests');
    const r = await ok(ana.db.rpc('create_service_request', { p_service: (await ok(service.from('services').select('id').eq('name', 'Pintura de fachada').single())).id,
      p_description: 'Con fotografía adjunta', p_commune: (await ok(service.from('communes').select('id').eq('name', 'Ñuñoa').single())).id, p_address: 'Calle 1', p_professional: pro.id, p_photos: [photo] }));
    expect(r).toBeTruthy();
    expect((await pro.db.storage.from('requests').download(photo)).error).toBeNull();
    expect((await rival.db.storage.from('requests').download(photo)).error).not.toBeNull();
    await fails(eva.db.rpc('create_service_request', { p_service: 1, p_description: 'Usando archivo ajeno', p_commune: 1, p_address: 'Calle 1', p_photos: [photo] }), /Archivo no válido/);
  });
});

it('limita la frecuencia de mensajes', async () => {
  const c = await actor('client');
  const conv = await ok(c.db.rpc('start_conversation', { p_professional: pro.id }));
  const res = await Promise.all(Array.from({ length: 45 }, (_, i) => c.db.rpc('send_message', { p_conversation: conv, p_body: `m${i}` })));
  expect(res.filter((r) => !r.error)).toHaveLength(40);
});

it('un profesional no cotiza solicitudes que no recibió', async () => {
  const r = await request(ana, pro);
  await fails(quote(rival, r), /no encontrada/);
});
