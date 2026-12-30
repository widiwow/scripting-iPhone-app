import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { supabase, unwrap } from '@/lib/supabase';
import { usePreferences } from '@/store/preferences';
import { useSession } from '@/store/session';

const HOUR = 3_600_000;
export const useCatalog = () => useQuery({
  queryKey: ['catalog'], staleTime: HOUR,
  queryFn: async () => {
    const rows = await unwrap(supabase.from('categories').select('*, subcategories(id, name, services(id, name, keywords, ref_price_min, ref_price_max, is_popular, is_active, service_credential_requirements(credential_code)))').order('sort'));
    return rows.map((c) => ({ ...c, services: c.subcategories.flatMap((s) => s.services.filter((x) => x.is_active).map((x) => ({
      ...x, subcategory: s.name, category_id: c.id, regulated: x.service_credential_requirements.length > 0 }))) }));
  },
});
export type Category = NonNullable<ReturnType<typeof useCatalog>['data']>[number];
export type Service = Category['services'][number];

export const useTerritory = () => useQuery({
  queryKey: ['territory'], staleTime: Infinity,
  queryFn: async () => {
    const [regions, communes] = await Promise.all([unwrap(supabase.from('regions').select('*').order('sort')), unwrap(supabase.from('communes').select('*').order('name'))]);
    return { regions, communes };
  },
});
export function useCommune() {
  const { data } = useTerritory();
  const preferred = usePreferences((s) => s.communeId);
  const own = useSession((s) => s.user?.commune_id);
  const id = preferred ?? own ?? null;
  return useMemo(() => data?.communes.find((c) => c.id === id) ?? null, [data, id]);
}
export const useCredentialTypes = () => useQuery({ queryKey: ['credential-types'], staleTime: HOUR, queryFn: () => unwrap(supabase.from('credential_types').select('*').order('sort')) });
export const useSettings = () => useQuery({ queryKey: ['settings'], queryFn: () => unwrap(supabase.from('platform_settings').select('*').single()) });
