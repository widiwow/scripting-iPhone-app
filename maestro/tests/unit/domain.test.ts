import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { actionLabel, bookingActions, bookingStatus, bookingStep, distanceKm, isReviewable, nearest, type BookingAction, type BookingStatus } from '@/lib/domain';

const sql = readdirSync('supabase/migrations').map((f) => readFileSync(`supabase/migrations/${f}`, 'utf8')).join('\n');
const block = /insert into booking_transitions values([\s\S]*?);/.exec(sql)![1]!;
const allowed = new Set([...block.matchAll(/\('(\w+)', '(\w+)', '(\w+)'\)/g)].map((m) => m.slice(1).join('>')));
const target: Partial<Record<BookingAction, BookingStatus[]>> = {
  schedule: ['scheduled'], en_route: ['en_route'], start: ['in_progress'], finish: ['work_finished'], approve: ['release_pending'], dispute: ['disputed'], cancel: ['cancelled', 'refund_pending'],
};
const statuses = Object.keys(bookingStatus) as BookingStatus[];
const roles = ['client', 'professional'] as const;

describe('acciones de la contratación', () => {
  it('lee las transiciones de la migración', () => expect(allowed.size).toBeGreaterThan(20));
  it('la interfaz solo ofrece lo que la base de datos permite', () => {
    for (const s of statuses) for (const r of roles) for (const a of bookingActions(s, r)) {
      const to = target[a]; if (to) expect(to.some((t) => allowed.has(`${s}>${t}>${r}`)), `${r}: ${a} desde ${s}`).toBe(true);
    }
  });
  it('la interfaz no omite ninguna transición de cliente o profesional', () => {
    for (const t of allowed) { const [from, to, role] = t.split('>') as [BookingStatus, BookingStatus, 'client']; if (!roles.includes(role)) continue;
      expect(bookingActions(from, role).some((a) => target[a]?.includes(to)), t).toBe(true); }
  });
  it('solo el cliente paga, aprueba y evalúa', () => { for (const s of statuses) for (const a of ['pay', 'approve', 'review'] as const) expect(bookingActions(s, 'professional')).not.toContain(a); });
  it('ofrece evaluar exactamente cuando corresponde', () => { for (const s of statuses) expect(bookingActions(s, 'client').includes('review')).toBe(isReviewable(s)); });
  it('toda acción tiene texto', () => { for (const s of statuses) for (const r of roles) for (const a of bookingActions(s, r)) expect(actionLabel[a]).toBeTruthy(); });
  it('el avance nunca retrocede en el camino normal', () => {
    const path: BookingStatus[] = ['payment_pending', 'payment_confirmed', 'scheduled', 'en_route', 'in_progress', 'work_finished', 'pending_approval', 'release_pending', 'released'];
    const steps = path.map(bookingStep); expect(steps).toEqual([...steps].sort((a, b) => a - b)); expect(steps[0]).toBe(0);
  });
});
describe('distancias', () => {
  const stgo = { lat: -33.4489, lng: -70.6693 }, valpo = { lat: -33.0472, lng: -71.6127 };
  it('calcula Santiago–Valparaíso', () => { expect(distanceKm(stgo, valpo)).toBeGreaterThan(95); expect(distanceKm(stgo, valpo)).toBeLessThan(102); });
  it('elige la más cercana', () => { expect(nearest([valpo, stgo], { lat: -33.45, lng: -70.6 })).toBe(stgo); expect(nearest([], stgo)).toBeNull(); });
});
