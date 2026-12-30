import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { supabase, unwrap } from '@/lib/supabase';
import { useUser } from '@/store/session';
import { useAction } from './client';

export interface Filters {
  query?: string; category?: number | null; service?: number | null; region?: number | null; commune?: number | null; maxKm?: number | null;
  priceMin?: number | null; priceMax?: number | null; minRating?: number | null; weekday?: number | null; identity?: boolean; certified?: boolean; minJobs?: number | null; sort?: string;
}
const PAGE = 20;
export function searchArgs(f: Filters, offset = 0, limit = PAGE) {
  const opt = <T,>(v: T | null | undefined) => v ?? undefined;
  return {
    p_query: f.query?.trim() || undefined, p_category: opt(f.category), p_service: opt(f.service), p_region: opt(f.region), p_commune: opt(f.commune), p_max_km: opt(f.maxKm),
    p_price_min: f.priceMin || undefined, p_price_max: f.priceMax || undefined, p_min_rating: opt(f.minRating), p_weekday: opt(f.weekday), p_identity: !!f.identity, p_certified: !!f.certified,
    p_min_jobs: opt(f.minJobs), p_sort: f.sort ?? 'relevance', p_limit: limit, p_offset: offset,
  };
}
const search = (f: Filters, offset?: number, limit?: number) => unwrap(supabase.rpc('search_professionals', searchArgs(f, offset, limit)));
export type ProfessionalHit = Awaited<ReturnType<typeof search>>[number];

export const useSearch = (f: Filters) => useInfiniteQuery({
  queryKey: ['search', f], initialPageParam: 0, placeholderData: keepPreviousData, queryFn: ({ pageParam }) => search(f, pageParam),
  getNextPageParam: (last, pages) => { const n = pages.length * PAGE; return last[0] && last[0].total_count > n ? n : undefined; },
});
export const useTopProfessionals = (f: Filters, limit = 6) => useQuery({ queryKey: ['search', 'top', f, limit], queryFn: () => search(f, 0, limit) });

export const useProfessional = (id: string) => useQuery({
  queryKey: ['professional', id], enabled: !!id,
  queryFn: async () => {
    const [profile, certifications, history, reviews, favorite] = await Promise.all([
      unwrap(supabase.from('professional_profiles').select(`*, communes!professional_profiles_commune_id_fkey(name, lat, lng), professional_services(price_from, services(id, name, subcategories(name, categories(id, name, icon)))),
        service_areas(communes(name)), availability(*), portfolios(*)`).eq('user_id', id).maybeSingle()),
      unwrap(supabase.rpc('public_certifications', { p_professional: id })), unwrap(supabase.rpc('professional_history', { p_professional: id })),
      unwrap(supabase.from('reviews').select('*').eq('professional_id', id).eq('visibility', 'published').order('created_at', { ascending: false }).limit(20)),
      supabase.from('favorites').select('professional_id').eq('professional_id', id).maybeSingle(),
    ]);
    return { profile, certifications, history, reviews, favorite: !!favorite.data };
  },
});

export const useFavorites = () => useQuery({
  queryKey: ['favorites'],
  queryFn: () => unwrap(supabase.from('favorites').select('professional_id, professional_profiles(display_name, headline, avatar_path, rating_avg, rating_count, is_demo)').order('created_at', { ascending: false })),
});
export function useToggleFavorite() {
  const user = useUser();
  return useAction(async ({ id, on }: { id: string; on: boolean }) => {
    const { error } = on ? await supabase.from('favorites').upsert({ user_id: user.id, professional_id: id }, { ignoreDuplicates: true })
      : await supabase.from('favorites').delete().eq('professional_id', id).eq('user_id', user.id);
    if (error) throw error;
  }, { invalidate: ['favorites', 'professional', 'search'] });
}
