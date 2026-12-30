import type { Session } from '@supabase/supabase-js';
import { create } from 'zustand';
import { isConfigured, supabase } from '@/lib/supabase';
import type { Tables } from '@/types/database';

interface SessionState { ready: boolean; session: Session | null; user: Tables<'users'> | null; loadError: boolean; refresh(): Promise<void> }
export const useSession = create<SessionState>((set, get) => ({
  ready: false, session: null, user: null, loadError: false,
  async refresh() {
    const id = get().session?.user.id;
    if (!id) return set({ user: null, ready: true, loadError: false });
    const { data, error } = await supabase.from('users').select('*').eq('id', id).maybeSingle();
    if (get().session?.user.id !== id) return; // cambió la sesión mientras cargaba
    set(error ? { loadError: true, ready: true } : { user: data, loadError: false, ready: true });
  },
}));

export function startSession(): () => void {
  if (!isConfigured) { useSession.setState({ ready: true }); return () => {}; }
  const { data } = supabase.auth.onAuthStateChange((_event, session) => {
    const same = useSession.getState().session?.user.id === session?.user.id;
    useSession.setState({ session });
    // Fuera del callback: supabase-js mantiene un bloqueo mientras lo ejecuta.
    if (!same || !useSession.getState().ready) setTimeout(() => void useSession.getState().refresh(), 0);
  });
  return () => data.subscription.unsubscribe();
}
/** Usuario autenticado. Solo para pantallas detrás del acceso. */
export function useUser(): Tables<'users'> {
  const user = useSession((s) => s.user);
  if (!user) throw new Error('Se requiere una sesión.');
  return user;
}
