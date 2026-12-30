import { safeEqual } from './signature.ts';

const URL_BASE = Deno.env.get('SUPABASE_URL')!;
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

/** Error cuyo mensaje es apto para mostrar al usuario. */
export class PublicError extends Error {
  constructor(message: string, public status = 400) { super(message); }
}

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

export function serve(handler: (req: Request) => Promise<Response>) {
  Deno.serve(async (req) => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
    if (req.method !== 'POST') return json({ error: 'Método no permitido' }, 405);
    try {
      return await handler(req);
    } catch (e) {
      if (e instanceof PublicError) return json({ error: e.message }, e.status);
      console.error(e);
      return json({ error: 'Ocurrió un error inesperado.' }, 500);
    }
  });
}

/** Autorización del usuario que llama; con ella PostgREST aplica RLS y auth.uid(). */
export function userAuth(req: Request): string {
  const auth = req.headers.get('Authorization');
  if (!auth?.startsWith('Bearer ')) throw new PublicError('Debes iniciar sesión.', 401);
  return auth;
}

export async function rest(path: string, init: RequestInit & { as?: string } = {}) {
  const { as, ...rest } = init;
  const res = await fetch(`${URL_BASE}/rest/v1/${path}`, {
    ...rest,
    headers: {
      apikey: as ? ANON_KEY : SERVICE_KEY,
      Authorization: as ?? `Bearer ${SERVICE_KEY}`,
      'Content-Type': 'application/json',
      ...rest.headers,
    },
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) throw new PublicError(data?.message ?? 'Solicitud no válida.', res.status >= 500 ? 500 : res.status);
  return data;
}

/** Sin `as` se ejecuta con service_role. */
export const rpc = (fn: string, args: Record<string, unknown>, as?: string) =>
  rest(`rpc/${fn}`, { method: 'POST', body: JSON.stringify(args), as });

export function isCron(req: Request): boolean {
  const secret = Deno.env.get('CRON_SECRET') ?? '';
  return secret.length >= 16 && safeEqual(req.headers.get('x-cron-secret') ?? '', secret);
}

export async function removeUserFiles(userId: string) {
  const headers = { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}`, 'Content-Type': 'application/json' };
  for (const bucket of ['avatars', 'portfolio', 'requests', 'chat', 'documents']) {
    for (;;) {
      const list = await fetch(`${URL_BASE}/storage/v1/object/list/${bucket}`, {
        method: 'POST', headers, body: JSON.stringify({ prefix: userId, limit: 100 }),
      });
      if (!list.ok) throw new Error(`No se pudo listar ${bucket}`);
      const files: { name: string }[] = await list.json();
      if (files.length === 0) break;
      const del = await fetch(`${URL_BASE}/storage/v1/object/${bucket}`, {
        method: 'DELETE', headers, body: JSON.stringify({ prefixes: files.map((f) => `${userId}/${f.name}`) }),
      });
      if (!del.ok) throw new Error(`No se pudo borrar en ${bucket}`);
    }
  }
}

export const functionUrl = (name: string) => `${URL_BASE}/functions/v1/${name}`;
