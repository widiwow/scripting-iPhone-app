import { json, removeUserFiles, rest, rpc, serve, userAuth } from '../_shared/http.ts';

serve(async (req) => {
  const auth = userAuth(req);
  const [me] = await rest('users?select=id,role&limit=1&order=created_at&id=eq.' + JSON.parse(atob(auth.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).sub, { as: auth });
  await rpc('delete_my_account', {}, auth); // valida y anonimiza; si falla, no se borra nada
  await removeUserFiles(me.id);
  return json({ deleted: true });
});
