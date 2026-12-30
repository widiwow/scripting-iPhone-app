import type { Enums } from '@/types/database';

export type BookingStatus = Enums<'booking_status'>;
export type Tone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';
type Meta = { label: string; tone: Tone };

export const bookingStatus: Record<BookingStatus, Meta> = {
  payment_pending: { label: 'Pago pendiente', tone: 'warning' }, payment_confirmed: { label: 'Pago confirmado', tone: 'success' },
  scheduled: { label: 'Trabajo programado', tone: 'info' }, en_route: { label: 'Profesional en camino', tone: 'info' },
  in_progress: { label: 'Trabajo iniciado', tone: 'info' }, work_finished: { label: 'Trabajo finalizado', tone: 'info' },
  pending_approval: { label: 'Pendiente de aprobación', tone: 'warning' }, release_pending: { label: 'Liberación en proceso', tone: 'info' },
  released: { label: 'Pago liberado', tone: 'success' }, disputed: { label: 'Disputa abierta', tone: 'danger' },
  refund_pending: { label: 'Reembolso en proceso', tone: 'warning' }, refunded: { label: 'Reembolsado', tone: 'neutral' }, cancelled: { label: 'Cancelado', tone: 'neutral' },
};
export const requestStatus: Record<Enums<'request_status'>, Meta> = {
  sent: { label: 'Solicitud enviada', tone: 'info' }, quoted: { label: 'Presupuesto recibido', tone: 'warning' }, accepted: { label: 'Presupuesto aceptado', tone: 'success' },
  cancelled: { label: 'Cancelada', tone: 'neutral' }, expired: { label: 'Vencida', tone: 'neutral' },
};
export const quotationStatus: Record<Enums<'quotation_status'>, Meta> = {
  sent: { label: 'Vigente', tone: 'info' }, changes_requested: { label: 'Cambios solicitados', tone: 'warning' }, accepted: { label: 'Aceptado', tone: 'success' },
  rejected: { label: 'Rechazado', tone: 'neutral' }, superseded: { label: 'Reemplazado', tone: 'neutral' }, withdrawn: { label: 'Retirado', tone: 'neutral' }, expired: { label: 'Vencido', tone: 'neutral' },
};
export const paymentStatus: Record<Enums<'payment_status'>, Meta> = {
  created: { label: 'Creado', tone: 'neutral' }, pending: { label: 'Pendiente', tone: 'warning' }, approved: { label: 'Aprobado', tone: 'success' }, rejected: { label: 'Rechazado', tone: 'danger' },
  cancelled: { label: 'Anulado', tone: 'neutral' }, amount_mismatch: { label: 'En revisión', tone: 'danger' }, partially_refunded: { label: 'Reembolso parcial', tone: 'info' },
  refunded: { label: 'Reembolsado', tone: 'info' }, charged_back: { label: 'Contracargo', tone: 'danger' },
};
export const settlementStatus: Record<Enums<'settlement_status'>, Meta> = {
  pending: { label: 'Pendiente', tone: 'warning' }, processing: { label: 'Procesando', tone: 'info' }, completed: { label: 'Completada', tone: 'success' },
  failed: { label: 'Fallida', tone: 'danger' }, manual_required: { label: 'Requiere transferencia', tone: 'warning' },
};
export const reviewState: Record<Enums<'review_state'>, Meta> = {
  pending: { label: 'En revisión', tone: 'warning' }, approved: { label: 'Aprobada', tone: 'success' }, rejected: { label: 'Rechazada', tone: 'danger' }, expired: { label: 'Vencida', tone: 'neutral' },
};
export const urgency: Record<Enums<'request_urgency'>, string> = { flexible: 'Sin apuro', this_week: 'Esta semana', urgent: 'Urgente' };
export const disputeReasons: Record<string, string> = {
  not_done: 'El trabajo no se realizó', poor_quality: 'Calidad deficiente', different_from_quote: 'Distinto a lo presupuestado', damage: 'Daños en el hogar', no_show: 'No se presentó', other: 'Otro motivo',
};
export const verificationLevels = ['', 'Cuenta registrada', 'Identidad en revisión', 'Identidad verificada', 'Certificaciones verificadas', 'Con historial de trabajos'];

const CLOSED: BookingStatus[] = ['released', 'cancelled', 'refunded'];
export const isClosed = (s: BookingStatus) => CLOSED.includes(s);
export const isReviewable = (s: BookingStatus) => s === 'released' || s === 'release_pending';

export type BookingAction = 'pay' | 'schedule' | 'en_route' | 'start' | 'finish' | 'approve' | 'dispute' | 'cancel' | 'review';
/** Acciones que la interfaz ofrece. El backend las valida otra vez con su propia máquina de estados. */
export function bookingActions(status: BookingStatus, role: 'client' | 'professional'): BookingAction[] {
  const client: Partial<Record<BookingStatus, BookingAction[]>> = {
    payment_pending: ['pay', 'cancel'], payment_confirmed: ['cancel'], scheduled: ['dispute', 'cancel'], en_route: ['dispute'], in_progress: ['dispute'],
    pending_approval: ['approve', 'dispute'], release_pending: ['review'], released: ['review'],
  };
  const professional: Partial<Record<BookingStatus, BookingAction[]>> = {
    payment_pending: ['cancel'], payment_confirmed: ['schedule', 'cancel'], scheduled: ['en_route', 'cancel'], en_route: ['start'], in_progress: ['finish', 'dispute'], pending_approval: ['dispute'],
  };
  return (role === 'client' ? client : professional)[status] ?? [];
}
export const actionLabel: Record<BookingAction, string> = {
  pay: 'Pagar', schedule: 'Confirmar visita', en_route: 'Voy en camino', start: 'Iniciar trabajo', finish: 'Terminar trabajo', approve: 'Confirmar trabajo conforme',
  dispute: 'Reportar un problema', cancel: 'Cancelar contratación', review: 'Evaluar al profesional',
};

/** Pasos visibles del seguimiento y cuál está activo. */
const STEPS: { label: string; statuses: BookingStatus[] }[] = [
  { label: 'Pago', statuses: ['payment_pending'] }, { label: 'Visita', statuses: ['payment_confirmed', 'scheduled', 'en_route'] },
  { label: 'Trabajo', statuses: ['in_progress', 'work_finished'] }, { label: 'Aprobación', statuses: ['pending_approval', 'disputed'] }, { label: 'Cierre', statuses: ['release_pending', 'released'] },
];
export const bookingSteps = STEPS.map((s) => s.label);
export const bookingStep = (s: BookingStatus) => (s === 'released' ? STEPS.length : STEPS.findIndex((x) => x.statuses.includes(s)));

const KM = Math.PI / 180;
export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const h = Math.sin(((b.lat - a.lat) * KM) / 2) ** 2 + Math.cos(a.lat * KM) * Math.cos(b.lat * KM) * Math.sin(((b.lng - a.lng) * KM) / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(h)));
}
export const nearest = <T extends { lat: number; lng: number }>(items: T[], p: { lat: number; lng: number }) =>
  items.reduce<T | null>((best, x) => (!best || distanceKm(p, x) < distanceKm(p, best) ? x : best), null);
