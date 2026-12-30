import { randomUUID } from 'node:crypto';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { expect, inject } from 'vitest';
import { hmacSha256Hex } from '../../supabase/functions/_shared/signature';

export const env = inject('sb');
const opts = { auth: { persistSession: false, autoRefreshToken: false } };
export const service = createClient(env.url, env.secret, opts);
export const anon = () => createClient(env.url, env.key, opts);
export interface Actor { id: string; email: string; db: SupabaseClient }
export const PASSWORD = 'Prueba.2026';

export async function ok<T>(p: PromiseLike<{ data: T; error: { message: string } | null }>): Promise<NonNullable<T>> {
  const { data, error } = await p;
  if (error) throw new Error(error.message);
  return data as NonNullable<T>;
}
export async function fails(p: PromiseLike<{ error: { message: string } | null }>, pattern: RegExp) {
  const { error } = await p;
  expect(error?.message ?? 'SIN ERROR').toMatch(pattern);
}

export async function commune(name = 'Ñuñoa'): Promise<number> {
  return (await ok(service.from('communes').select('id').eq('name', name).single())).id;
}
export async function serviceId(name: string): Promise<number> {
  return (await ok(service.from('services').select('id').eq('name', name).single())).id;
}

export async function actor(role: 'client' | 'professional' | 'admin', first = 'Prueba'): Promise<Actor> {
  const email = `t-${randomUUID()}@maestro.test`;
  const { data, error } = await service.auth.admin.createUser({
    email, password: PASSWORD, email_confirm: true,
    user_metadata: { role: role === 'admin' ? 'client' : role, first_name: first, last_name: 'Test', commune_id: await commune() },
  });
  if (error) throw error;
  if (role === 'admin') await ok(service.from('users').update({ role: 'admin' }).eq('id', data.user.id).select());
  const db = anon();
  const login = await db.auth.signInWithPassword({ email, password: PASSWORD });
  if (login.error) throw login.error;
  return { id: data.user.id, email, db };
}

/** Profesional publicado que ofrece el servicio indicado (no regulado). */
export async function publishedPro(service_name = 'Pintura de fachada', first = 'Pro'): Promise<Actor> {
  const pro = await actor('professional', first);
  await ok(pro.db.from('professional_services').insert({ professional_id: pro.id, service_id: await serviceId(service_name), price_from: 50000 }).select());
  await ok(pro.db.from('professional_profiles').update({ is_published: true, bio: 'Perfil de prueba' }).eq('user_id', pro.id).select());
  return pro;
}

export const day = (n: number) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);

export async function request(client: Actor, pro: Actor | null, service_name = 'Pintura de fachada'): Promise<string> {
  return ok(client.db.rpc('create_service_request', {
    p_service: await serviceId(service_name), p_description: 'Descripción de prueba suficientemente larga', p_commune: await commune(),
    p_address: 'Calle Secreta 123', p_desired_date: day(3), p_professional: pro?.id ?? null,
  }));
}
export const quote = (pro: Actor, requestId: string, over: Record<string, unknown> = {}) => pro.db.rpc('submit_quotation', {
  p_request: requestId, p_description: 'Trabajo completo de prueba', p_labor: 80000, p_materials: 20000, p_extras: 0,
  p_date: day(4), p_hours: 5, p_conditions: '', p_valid_until: day(10), ...over,
});
export async function booking(client: Actor, pro: Actor): Promise<string> {
  const q = await ok(quote(pro, await request(client, pro)));
  return ok(client.db.rpc('accept_quotation', { p_quotation: q }));
}
export const advance = (a: Actor, id: string, action: string, note?: string) => a.db.rpc('advance_booking', { p_booking: id, p_action: action, p_note: note ?? null });
export const statusOf = async (id: string) => (await ok(service.from('bookings').select('status').eq('id', id).single())).status;

export async function fn(a: Actor, name: string, body: object) {
  const { data } = await a.db.auth.getSession();
  const res = await fetch(`${env.url}/functions/v1/${name}`, {
    method: 'POST', headers: { Authorization: `Bearer ${data.session!.access_token}`, apikey: env.key, 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
}
export async function webhook(event: object, { secret = env.webhookSecret, ts = Math.floor(Date.now() / 1000) } = {}) {
  const body = JSON.stringify(event);
  const res = await fetch(`${env.url}/functions/v1/payment-webhook?provider=sandbox`, {
    method: 'POST', headers: { 'x-signature': `ts=${ts},v1=${await hmacSha256Hex(secret, `${ts}.${body}`)}` }, body,
  });
  return { status: res.status, body: await res.json() };
}
export async function pay(client: Actor, bookingId: string): Promise<string> {
  const created = await fn(client, 'create-payment', { booking_id: bookingId, idempotency_key: randomUUID() });
  expect(created.status, JSON.stringify(created.body)).toBe(200);
  const done = await fn(client, 'sandbox-checkout', { payment_id: created.body.payment_id, outcome: 'approved' });
  expect(done.body).toEqual({ result: 'applied' });
  return created.body.payment_id;
}
export async function work(pro: Actor, id: string) {
  for (const a of ['schedule', 'en_route', 'start', 'finish']) await ok(advance(pro, id, a));
}
export async function upload(a: Actor, bucket: string, name = `${randomUUID()}.png`) {
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
  const path = `${a.id}/${name}`;
  await ok(a.db.storage.from(bucket).upload(path, png, { contentType: 'image/png' }));
  return path;
}
