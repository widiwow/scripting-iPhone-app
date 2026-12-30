import { randomUUID } from 'node:crypto';
import { expect, it } from 'vitest';
import { actor, anon, commune, env, fails, fn, ok, service, PASSWORD } from './helpers';

async function mailCode(to: string): Promise<string> {
  for (let i = 0; i < 40; i++) {
    const list = await (await fetch(`${env.mail}/api/v1/search?query=${encodeURIComponent(`to:${to}`)}`)).json();
    if (list.messages?.[0]) {
      const msg = await (await fetch(`${env.mail}/api/v1/message/${list.messages[0].ID}`)).json();
      const code = /\b(\d{6})\b/.exec(msg.Text)?.[1];
      if (code) return code;
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error('No llegó el correo');
}

it('registro: exige confirmar el correo, crea el perfil según el rol y persiste los datos', async () => {
  const email = `t-${randomUUID()}@maestro.test`;
  const db = anon();
  const { data, error } = await db.auth.signUp({ email, password: PASSWORD, options: { data: {
    role: 'professional', first_name: 'Ana', last_name: 'Pérez', phone: '+56912345678', commune_id: await commune(), terms_version: '1' } } });
  expect(error).toBeNull();
  expect(data.session).toBeNull();
  await fails(anon().auth.signInWithPassword({ email, password: PASSWORD }), /not confirmed/i);
  await ok(db.auth.verifyOtp({ email, token: await mailCode(email), type: 'email' }) as never);
  const me = await ok(db.from('users').select('*').single());
  expect(me).toMatchObject({ role: 'professional', first_name: 'Ana', phone: '+56912345678', status: 'active' });
  const profile = await ok(db.from('professional_profiles').select('*').eq('user_id', me.id).single());
  expect(profile).toMatchObject({ display_name: 'Ana Pérez', verification_level: 1, is_published: false });
});

it('el registro nunca concede el rol administrador', async () => {
  const { data } = await service.auth.admin.createUser({ email: `t-${randomUUID()}@maestro.test`, password: PASSWORD, email_confirm: true, user_metadata: { role: 'admin' } });
  expect((await ok(service.from('users').select('role').eq('id', data.user!.id).single())).role).toBe('client');
});

it('recupera la contraseña con código y cierra sesión', async () => {
  const u = await actor('client');
  const db = anon();
  await ok(db.auth.resetPasswordForEmail(u.email) as never);
  await ok(db.auth.verifyOtp({ email: u.email, token: await mailCode(u.email), type: 'recovery' }) as never);
  expect((await db.auth.updateUser({ password: 'Nueva.2027' })).error).toBeNull();
  expect((await anon().auth.signInWithPassword({ email: u.email, password: PASSWORD })).error).not.toBeNull();
  expect((await anon().auth.signInWithPassword({ email: u.email, password: 'Nueva.2027' })).error).toBeNull();
  await db.auth.signOut();
  expect((await db.auth.getSession()).data.session).toBeNull();
});

it('una cuenta suspendida no puede operar', async () => {
  const [admin, client] = await Promise.all([actor('admin'), actor('client')]);
  await ok(admin.db.rpc('admin_set_user_status', { p_user: client.id, p_status: 'suspended', p_reason: 'Prueba' }));
  await fails(client.db.rpc('search_professionals', {}), /suspendida/);
});

it('exporta y elimina los datos personales', async () => {
  const c = await actor('client', 'Borrable');
  await ok(c.db.storage.from('requests').upload(`${c.id}/a.png`, Buffer.from('x'), { contentType: 'image/png' }));
  expect((await ok(c.db.rpc('export_my_data'))).user.first_name).toBe('Borrable');
  expect(await fn(c, 'delete-account', {})).toEqual({ status: 200, body: { deleted: true } });
  expect(await ok(service.from('users').select('status,first_name,phone,commune_id').eq('id', c.id).single()))
    .toEqual({ status: 'deleted', first_name: 'Usuario', phone: null, commune_id: null });
  expect((await ok(service.storage.from('requests').list(c.id))).length).toBe(0);
  expect((await anon().auth.signInWithPassword({ email: c.email, password: PASSWORD })).error).not.toBeNull();
});
