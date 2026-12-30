// Envía por Expo Push las notificaciones que aún no salieron. Programar cada minuto con x-cron-secret.
import { isCron, json, PublicError, rest, serve } from '../_shared/http.ts';

serve(async (req) => {
  if (!isCron(req)) throw new PublicError('No autorizado.', 401);
  const since = new Date(Date.now() - 3600_000).toISOString();
  const pending: { id: string; user_id: string; title: string; body: string; link: string | null }[] =
    await rest(`notifications?pushed_at=is.null&created_at=gte.${since}&order=created_at&limit=100&select=id,user_id,title,body,link`);
  if (pending.length === 0) return json({ sent: 0 });
  const users = [...new Set(pending.map((n) => n.user_id))];
  const tokens: { token: string; user_id: string }[] = await rest(`push_tokens?user_id=in.(${users.join(',')})&select=token,user_id`);
  const messages = pending.flatMap((n) => tokens.filter((t) => t.user_id === n.user_id)
    .map((t) => ({ to: t.token, title: n.title, body: n.body, sound: 'default', data: { link: n.link } })));
  for (let i = 0; i < messages.length; i += 100) {
    const chunk = messages.slice(i, i + 100);
    const res = await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(chunk),
    });
    if (!res.ok) throw new Error(`Expo Push respondió ${res.status}`);
    const { data } = await res.json();
    const dead = chunk.filter((_, j) => data?.[j]?.details?.error === 'DeviceNotRegistered').map((m) => `"${m.to}"`);
    if (dead.length) await rest(`push_tokens?token=in.(${encodeURIComponent(dead.join(','))})`, { method: 'DELETE' });
  }
  await rest(`notifications?id=in.(${pending.map((n) => n.id).join(',')})`, { method: 'PATCH', body: JSON.stringify({ pushed_at: new Date().toISOString() }) });
  return json({ sent: messages.length });
});
