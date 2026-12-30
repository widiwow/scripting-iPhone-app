// Solicitudes, presupuestos, contrataciones, pagos y disputas.
import { useQuery } from '@tanstack/react-query';
import * as Crypto from 'expo-crypto';
import type { BookingAction } from '@/lib/domain';
import { invoke, supabase, unwrap } from '@/lib/supabase';
import { useUser } from '@/store/session';
import { useAction } from './client';

const WORK = ['requests', 'request', 'bookings', 'booking', 'dashboard', 'notifications', 'payments', 'settlements', 'admin'];

export const useRequests = () => {
  const user = useUser();
  return useQuery({
    queryKey: ['requests', user.id],
    queryFn: () => unwrap(supabase.from('service_requests').select('*, services(name), communes(name), request_recipients(status, professional_id), quotations(id, status, professional_id, total)').order('created_at', { ascending: false }).limit(100)),
  });
};
export type RequestRow = NonNullable<ReturnType<typeof useRequests>['data']>[number];

export const useRequest = (id: string) => useQuery({
  queryKey: ['request', id], enabled: !!id,
  queryFn: () => unwrap(supabase.from('service_requests').select(`*, services(name, ref_price_min, ref_price_max), communes(name), request_photos(id, path), request_addresses(address_line), bookings(id),
    request_recipients(status, professional_id), quotations(*, professional_profiles(display_name, avatar_path, rating_avg, rating_count, identity_verified, certification_verified, completed_jobs, is_demo))`)
    .eq('id', id).order('created_at', { referencedTable: 'quotations', ascending: false }).maybeSingle()),
});
export type QuotationRow = NonNullable<ReturnType<typeof useRequest>['data']>['quotations'][number];

export const useBookings = () => {
  const user = useUser();
  return useQuery({ queryKey: ['bookings', user.id], queryFn: () => unwrap(supabase.from('bookings').select('*, reviews(id)').order('created_at', { ascending: false }).limit(200)) });
};
export type BookingRow = NonNullable<ReturnType<typeof useBookings>['data']>[number];

export const useBooking = (id: string) => useQuery({
  queryKey: ['booking', id], enabled: !!id,
  queryFn: () => unwrap(supabase.from('bookings').select(`*, booking_events(*), conversations(id), reviews(*), disputes(*, dispute_photos(id, path)), payments(*), payouts(*), refunds(*),
    service_requests(description, communes(name, lat, lng), request_addresses(address_line), request_photos(id, path))`).eq('id', id).order('id', { referencedTable: 'booking_events' }).maybeSingle()),
});
export type BookingDetail = NonNullable<ReturnType<typeof useBooking>['data']>;
export interface Terms { description: string; labor: number; materials: number; extras: number; total: number; estimated_date: string; estimated_hours: number; conditions: string }

/** Pide al servidor ejecutar liberaciones o reembolsos pendientes. Si falla, la tarea programada lo retoma. */
export const settle = (bookingId: string) => invoke('process-settlements', { booking_id: bookingId }).catch(() => undefined);

export const useAdvance = (id: string) => useAction(async ({ action, note, date }: { action: Exclude<BookingAction, 'pay' | 'dispute' | 'review'>; note?: string; date?: string }) => {
  const status = await unwrap(supabase.rpc('advance_booking', { p_booking: id, p_action: action, p_note: note, p_date: date }));
  if (status === 'release_pending' || status === 'refund_pending') await settle(id);
}, { invalidate: WORK, success: 'Estado actualizado' });

export const useCreateRequest = (onDone: (id: string) => void) => useAction(
  (args: { p_service: number; p_description: string; p_commune: number; p_address: string; p_desired_date?: string; p_urgency: 'flexible' | 'this_week' | 'urgent'; p_professional?: string; p_photos: string[] }) =>
    unwrap(supabase.rpc('create_service_request', args)), { invalidate: WORK, success: 'Solicitud enviada', onDone });

export const useRequestAction = (id: string) => useAction(async (action: 'cancel' | 'decline' | 'view') => {
  const { error } = action === 'cancel' ? await supabase.rpc('cancel_request', { p_request: id }) : await supabase.rpc('respond_request', { p_request: id, p_action: action });
  if (error) throw error;
}, { invalidate: WORK });

export const useSubmitQuotation = (onDone: () => void) => useAction(
  (args: { p_request: string; p_description: string; p_labor: number; p_materials: number; p_extras: number; p_date: string; p_hours: number; p_conditions: string; p_valid_until: string }) =>
    unwrap(supabase.rpc('submit_quotation', args)), { invalidate: WORK, success: 'Presupuesto enviado', onDone });

export const useAnswerQuotation = () => useAction(async ({ id, note, changes }: { id: string; note?: string; changes?: boolean }) => {
  const { error } = await supabase.rpc('reject_quotation', { p_quotation: id, p_note: note, p_request_changes: changes });
  if (error) throw error;
}, { invalidate: WORK, success: 'Respuesta enviada' });
export const useWithdrawQuotation = () => useAction(async (id: string) => {
  const { error } = await supabase.rpc('withdraw_quotation', { p_quotation: id });
  if (error) throw error;
}, { invalidate: WORK, success: 'Presupuesto retirado' });
export const useAcceptQuotation = (onDone: (bookingId: string) => void) => useAction((id: string) => unwrap(supabase.rpc('accept_quotation', { p_quotation: id })), { invalidate: [...WORK, 'conversations'], onDone });

export interface Checkout { payment_id: string; provider: 'sandbox' | 'mercadopago'; checkout_url: string | null }
export const useStartPayment = (bookingId: string, onDone: (c: Checkout) => void) =>
  useAction(() => invoke<Checkout>('create-payment', { booking_id: bookingId, idempotency_key: Crypto.randomUUID() }), { onDone });
export const useSandboxPayment = (onDone: (outcome: 'approved' | 'rejected') => void) => useAction(
  (v: { payment_id: string; outcome: 'approved' | 'rejected' }) => invoke('sandbox-checkout', v), { invalidate: WORK, onDone: (_r, v) => onDone(v.outcome) });

export const useOpenDispute = (onDone: () => void) => useAction(
  (args: { p_booking: string; p_reason: string; p_description: string; p_photos: string[] }) => unwrap(supabase.rpc('open_dispute', args)), { invalidate: WORK, success: 'Disputa registrada', onDone });
export const useCreateReview = (onDone: () => void) => useAction(
  (args: { p_booking: string; p_quality: number; p_punctuality: number; p_communication: number; p_value: number; p_comment: string }) => unwrap(supabase.rpc('create_review', args)),
  { invalidate: [...WORK, 'professional'], success: '¡Gracias por tu reseña!', onDone });
export const useReportReview = () => useAction(async ({ id, reason }: { id: string; reason: string }) => {
  const { error } = await supabase.rpc('report_review', { p_review: id, p_reason: reason });
  if (error) throw error;
}, { success: 'Denuncia enviada a revisión' });

/** Movimientos de dinero visibles para el usuario (RLS decide cuáles). */
export const useMyPayments = () => {
  const user = useUser();
  return useQuery({
    queryKey: ['payments', user.id],
    queryFn: async () => user.role === 'professional'
      ? { payouts: await unwrap(supabase.from('payouts').select('*, bookings(code, service_name, client_name)').order('created_at', { ascending: false }).limit(200)), payments: [] }
      : { payments: await unwrap(supabase.from('payments').select('*, bookings(code, service_name, professional_name)').in('status', ['approved', 'refunded', 'partially_refunded', 'charged_back']).order('created_at', { ascending: false }).limit(200)), payouts: [] },
  });
};
