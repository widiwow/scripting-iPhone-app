import { useQuery } from '@tanstack/react-query';
import { unregisterPush } from '@/lib/push';
import { invoke, supabase, unwrap } from '@/lib/supabase';
import { useSession, useUser } from '@/store/session';
import { queryClient, useAction } from './client';

export async function signOut() {
  await unregisterPush();
  await supabase.auth.signOut();
  queryClient.clear();
}
export const useClientProfile = () => { const { id } = useUser(); return useQuery({ queryKey: ['client-profile', id], queryFn: () => unwrap(supabase.from('client_profiles').select('*').eq('user_id', id).maybeSingle()) }); };
export function useUpdateAccount(onDone?: () => void) {
  const user = useUser();
  return useAction(async (v: { first_name?: string; last_name?: string; phone?: string; commune_id?: number; avatar_path?: string; default_address?: string }) => {
    const { default_address, ...fields } = v;
    const { error } = await supabase.from('users').update(fields).eq('id', user.id);
    if (error) throw error;
    if (user.role === 'professional') {
      const patch = { ...(v.commune_id ? { commune_id: v.commune_id } : {}), ...(v.avatar_path ? { avatar_path: v.avatar_path } : {}) };
      if (Object.keys(patch).length) await supabase.from('professional_profiles').update(patch).eq('user_id', user.id);
    } else if (default_address !== undefined) await supabase.from('client_profiles').update({ default_address: default_address || null }).eq('user_id', user.id);
    await useSession.getState().refresh();
  }, { success: 'Datos actualizados', invalidate: ['client-profile', 'professional'], onDone });
}
export const useDeleteAccount = () => useAction(async () => { await invoke('delete-account', {}); await supabase.auth.signOut({ scope: 'local' }); queryClient.clear(); }, { success: 'Tu cuenta fue eliminada' });
