// Mensajes y notificaciones, con actualización en tiempo real.
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { supabase, unwrap } from '@/lib/supabase';
import { useSession, useUser } from '@/store/session';
import { useAction } from './client';

export const useConversations = () => {
  const user = useUser();
  return useQuery({
    queryKey: ['conversations', user.id],
    queryFn: async () => {
      const [rows, unread] = await Promise.all([unwrap(supabase.from('conversations').select('*, bookings(code, status), professional_profiles(avatar_path)').order('last_message_at', { ascending: false }).limit(100)), unwrap(supabase.rpc('unread_counts'))]);
      return rows.map((c) => ({ ...c, unread: Number(unread.find((u) => u.conversation_id === c.id)?.unread ?? 0) }));
    },
  });
};
export const useUnread = () => useConversations().data?.reduce((n, c) => n + c.unread, 0) ?? 0;
export const useConversation = (id: string) => useQuery({ queryKey: ['conversations', 'one', id], queryFn: () => unwrap(supabase.from('conversations').select('*, bookings(id, code, status)').eq('id', id).maybeSingle()) });

export function useMessages(id: string) {
  const qc = useQueryClient();
  const me = useUser().id;
  const query = useQuery({ queryKey: ['messages', id], queryFn: () => unwrap(supabase.from('messages').select('*').eq('conversation_id', id).order('created_at', { ascending: false }).limit(200)) });
  useEffect(() => {
    const read = () => void supabase.rpc('mark_conversation_read', { p_conversation: id }).then(() => qc.invalidateQueries({ queryKey: ['conversations'] }));
    read();
    const channel = supabase.channel(`chat:${id}`).on('postgres_changes', { event: '*', schema: 'public', table: 'messages', filter: `conversation_id=eq.${id}` }, (p) => {
      void qc.invalidateQueries({ queryKey: ['messages', id] });
      if (p.eventType === 'INSERT' && p.new.sender_id !== me) read();
    }).subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [id, me, qc]);
  return query;
}
export const useSendMessage = (id: string) => useAction((v: { body: string; image?: string }) => unwrap(supabase.rpc('send_message', { p_conversation: id, p_body: v.body, p_image: v.image })), { invalidate: ['messages', 'conversations'] });
export const useStartConversation = (onDone: (id: string) => void) => useAction((professional: string) => unwrap(supabase.rpc('start_conversation', { p_professional: professional })), { invalidate: ['conversations'], onDone });

export const useNotifications = () => {
  const user = useUser();
  return useQuery({ queryKey: ['notifications', user.id], queryFn: () => unwrap(supabase.from('notifications').select('*').order('created_at', { ascending: false }).limit(100)) });
};
export const useReadNotifications = () => useAction(async (id: string | null) => {
  const q = supabase.from('notifications').update({ read_at: new Date().toISOString() }).is('read_at', null);
  const { error } = await (id ? q.eq('id', id) : q);
  if (error) throw error;
}, { invalidate: ['notifications'] });

/** Una sola suscripción global: cada notificación nueva refresca lo que puede haber cambiado. */
export function useLiveUpdates() {
  const qc = useQueryClient();
  const id = useSession((s) => s.user?.id);
  useEffect(() => {
    if (!id) return;
    const channel = supabase.channel(`user:${id}`).on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${id}` }, () => {
      for (const key of ['notifications', 'conversations', 'requests', 'request', 'bookings', 'booking', 'dashboard', 'verification', 'professional', 'payments']) void qc.invalidateQueries({ queryKey: [key] });
    }).subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [id, qc]);
}
