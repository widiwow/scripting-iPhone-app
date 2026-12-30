// Gestión del propio perfil profesional.
import { useQuery } from '@tanstack/react-query';
import { supabase, unwrap } from '@/lib/supabase';
import { useUser } from '@/store/session';
import type { TablesUpdate } from '@/types/database';
import { useAction } from './client';

export const useMyProfile = () => {
  const { id } = useUser();
  return useQuery({ queryKey: ['professional', 'me', id], queryFn: () => unwrap(supabase.from('professional_profiles').select('*, professional_services(service_id, price_from), service_areas(commune_id), availability(*), portfolios(*)').eq('user_id', id).single()) });
};
const REFRESH = ['professional', 'search'];
export function useUpdateProfile() {
  const { id } = useUser();
  return useAction(async (patch: TablesUpdate<'professional_profiles'>) => { const { error } = await supabase.from('professional_profiles').update(patch).eq('user_id', id); if (error) throw error; }, { invalidate: REFRESH, success: 'Perfil actualizado' });
}
export function useSaveService() {
  const { id } = useUser();
  return useAction(async ({ service_id, price }: { service_id: number; price: number | null }) => {
    const { error } = price === null ? await supabase.from('professional_services').delete().eq('professional_id', id).eq('service_id', service_id)
      : await supabase.from('professional_services').upsert({ professional_id: id, service_id, price_from: price });
    if (error) throw error;
  }, { invalidate: REFRESH });
}
export function useSaveAvailability() {
  const { id } = useUser();
  return useAction(async ({ weekday, start, end }: { weekday: number; start: string | null; end?: string }) => {
    const { error } = start === null ? await supabase.from('availability').delete().eq('professional_id', id).eq('weekday', weekday)
      : await supabase.from('availability').upsert({ professional_id: id, weekday, start_time: start, end_time: end! });
    if (error) throw error;
  }, { invalidate: REFRESH });
}
export function useToggleArea() {
  const { id } = useUser();
  return useAction(async ({ commune, on }: { commune: number; on: boolean }) => {
    const { error } = on ? await supabase.from('service_areas').upsert({ professional_id: id, commune_id: commune }, { ignoreDuplicates: true }) : await supabase.from('service_areas').delete().eq('professional_id', id).eq('commune_id', commune);
    if (error) throw error;
  }, { invalidate: REFRESH });
}
export function useAddPortfolio() {
  const { id } = useUser();
  return useAction(async (v: { title: string; image_path: string }) => { const { error } = await supabase.from('portfolios').insert({ ...v, professional_id: id }); if (error) throw error; }, { invalidate: REFRESH, success: 'Trabajo agregado' });
}
export const useRemovePortfolio = () => useAction(async (p: { id: string; image_path: string }) => {
  const { error } = await supabase.from('portfolios').delete().eq('id', p.id);
  if (error) throw error;
  await supabase.storage.from('portfolio').remove([p.image_path]);
}, { invalidate: REFRESH });

export const useVerification = () => {
  const { id } = useUser();
  return useQuery({
    queryKey: ['verification', id],
    queryFn: async () => {
      const [identity, certifications] = await Promise.all([unwrap(supabase.from('identity_verifications').select('*').eq('user_id', id).order('created_at', { ascending: false }).limit(1)),
        unwrap(supabase.from('professional_certifications').select('*, credential_types(name, family)').eq('professional_id', id).order('created_at', { ascending: false }))]);
      return { identity: identity[0] ?? null, certifications };
    },
  });
};
export const useSubmitIdentity = (onDone: () => void) => useAction((a: { p_rut: string; p_front: string; p_back: string; p_selfie: string }) => unwrap(supabase.rpc('submit_identity', a)), { invalidate: ['verification', 'professional'], success: 'Documentos enviados a revisión', onDone });
export const useSubmitCertification = (onDone: () => void) => useAction((a: { p_code: string; p_title: string; p_issuer: string; p_identifier: string; p_expires?: string; p_document: string }) =>
  // El tipo generado no admite null, pero la función sí: null significa "no vence".
  unwrap(supabase.rpc('submit_certification', { ...a, p_expires: (a.p_expires ?? null) as string })), { invalidate: ['verification'], success: 'Certificación enviada a revisión', onDone });

export interface Dashboard { income_month: number; income_pending: number; active_jobs: number; completed_jobs: number; new_requests: number; series: { month: string; net: number; jobs: number }[] }
export const useDashboard = () => { const { id } = useUser(); return useQuery({ queryKey: ['dashboard', id], queryFn: async () => (await unwrap(supabase.rpc('professional_dashboard'))) as unknown as Dashboard }); };
