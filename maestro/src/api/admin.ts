// Panel administrativo. RLS y require_user('admin') protegen cada consulta en el backend.
import { useQuery } from '@tanstack/react-query';
import { supabase, unwrap } from '@/lib/supabase';
import type { Enums } from '@/types/database';
import { useAction } from './client';
import { settle } from './work';

const q = <T,>(key: unknown[], queryFn: () => Promise<T>) => ({ queryKey: ['admin', ...key], queryFn });
export interface AdminStats {
  users: number; professionals_active: number; professionals_verified: number; bookings: number; volume: number; commissions: number; disputes_open: number; verifications_pending: number;
  settlements_attention: number; reports_open: number; completion_rate: number | null; series: { month: string; volume: number; bookings: number }[];
}
export const useAdminStats = () => useQuery(q(['stats'], async () => (await unwrap(supabase.rpc('admin_stats'))) as unknown as AdminStats));
export const useAdminUsers = (search: string, role: Enums<'user_role'> | null) => useQuery(q(['users', search, role], () => {
  let r = supabase.from('users').select('*, professional_profiles!professional_profiles_user_id_fkey(verification_level, is_published, completed_jobs, rating_avg)').order('created_at', { ascending: false }).limit(60);
  if (role) r = r.eq('role', role);
  const term = search.trim().replace(/[^\p{L}\p{N}@.\- ]/gu, '');
  if (term) r = r.or(['first_name', 'last_name', 'email'].map((c) => `${c}.ilike."%${term}%"`).join(','));
  return unwrap(r);
}));
export const useAdminVerifications = () => useQuery(q(['verifications'], async () => {
  const [identities, certifications] = await Promise.all([
    unwrap(supabase.from('identity_verifications').select('*, users!identity_verifications_user_id_fkey(first_name, last_name, email)').order('created_at', { ascending: false }).limit(100)),
    unwrap(supabase.from('professional_certifications').select('*, credential_types(name, family, scope), professional_profiles(display_name)').order('created_at', { ascending: false }).limit(100))]);
  return { identities, certifications };
}));
export const useAdminBookings = (status: Enums<'booking_status'> | null) => useQuery(q(['bookings', status], () => {
  const r = supabase.from('bookings').select('*').order('created_at', { ascending: false }).limit(100);
  return unwrap(status ? r.eq('status', status) : r);
}));
export const useAdminFinance = () => useQuery(q(['finance'], async () => {
  const [payments, payouts, refunds] = await Promise.all([
    unwrap(supabase.from('payments').select('*, bookings(code, client_name), payment_events(id, reported_status, outcome, created_at)').order('created_at', { ascending: false }).limit(100)),
    unwrap(supabase.from('payouts').select('*, bookings(code, professional_name)').order('created_at', { ascending: false }).limit(100)),
    unwrap(supabase.from('refunds').select('*, bookings(code, client_name)').order('created_at', { ascending: false }).limit(100))]);
  return { payments, payouts, refunds };
}));
export const useAdminDisputes = () => useQuery(q(['disputes'], () => unwrap(supabase.from('disputes').select('*, bookings(id, code, service_name, client_id, client_name, professional_name, total, terms), dispute_photos(id, path)').order('created_at', { ascending: false }).limit(100))));
export const useAdminReviews = () => useQuery(q(['reviews'], async () => {
  const rows = await unwrap(supabase.from('reviews').select('*, professional_profiles(display_name), review_reports(reason, resolved_at)').order('created_at', { ascending: false }).limit(100));
  const open = (r: (typeof rows)[number]) => r.review_reports.filter((x) => !x.resolved_at).length;
  return rows.sort((a, b) => open(b) - open(a));
}));
export const useAudit = () => useQuery(q(['audit'], () => unwrap(supabase.from('admin_audit_logs').select('*, users(first_name, last_name)').order('id', { ascending: false }).limit(100))));

const after = { invalidate: ['admin', 'catalog', 'settings', 'booking', 'bookings'], success: 'Acción registrada' };
const call = async (r: PromiseLike<{ error: { message: string } | null }>) => { const { error } = await r; if (error) throw error; };
export const useReviewVerification = () => useAction((v: { kind: 'identity' | 'certification'; id: string; approve: boolean; note?: string }) =>
  call(supabase.rpc(v.kind === 'identity' ? 'admin_review_identity' : 'admin_review_certification', { p_id: v.id, p_approve: v.approve, p_note: v.note })), after);
export const useSetUserStatus = () => useAction((v: { id: string; status: 'active' | 'suspended'; reason: string }) => call(supabase.rpc('admin_set_user_status', { p_user: v.id, p_status: v.status, p_reason: v.reason })), after);
export const useModerateReview = () => useAction((v: { id: string; visibility: 'published' | 'hidden'; reason: string }) => call(supabase.rpc('admin_moderate_review', { p_review: v.id, p_visibility: v.visibility, p_reason: v.reason })), after);
export const useResolveDispute = () => useAction(async (v: { id: string; booking: string; resolution: Enums<'dispute_resolution'>; note: string; refund?: number }) => {
  await call(supabase.rpc('admin_resolve_dispute', { p_dispute: v.id, p_resolution: v.resolution, p_note: v.note, p_refund: v.refund }));
  await settle(v.booking);
}, after);
export const useAdminSettle = () => useAction(async (v: { kind: 'payout' | 'refund'; id: string; booking: string; action: 'retry' | 'manual'; reference?: string }) => {
  await call(supabase.rpc('admin_settle', { p_kind: v.kind, p_id: v.id, p_action: v.action, p_reference: v.reference }));
  if (v.action === 'retry') await settle(v.booking);
}, after);
export const useRunSettlement = () => useAction((booking: string) => settle(booking), after);
export const useSaveSettings = () => useAction((v: { rate: number; fixed: number; provider: Enums<'payment_provider'> }) => call(supabase.rpc('admin_update_settings', { p_rate: v.rate, p_fixed: v.fixed, p_provider: v.provider })), after);
export const useSaveCategory = () => useAction((v: { id: number; name: string; description: string; requirements: string; active: boolean }) =>
  call(supabase.rpc('admin_save_category', { p_id: v.id, p_name: v.name, p_description: v.description, p_requirements: v.requirements, p_active: v.active })), after);
