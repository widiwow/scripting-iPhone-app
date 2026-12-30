const clp = new Intl.NumberFormat('es-CL', { maximumFractionDigits: 0 });
export const money = (n: number | null | undefined) => `$${clp.format(n ?? 0)}`;
export const compactMoney = (n: number) => (n >= 1e6 ? `$${(n / 1e6).toFixed(1).replace('.', ',')} M` : n >= 1000 ? `$${Math.round(n / 1000)} mil` : money(n));

export const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export const WEEKDAYS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

/** Interpreta 'YYYY-MM-DD' como fecha local (new Date() la correría un día en Chile). */
export function parseDay(day: string): Date {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y!, m! - 1, d);
}
export const toDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const addDays = (n: number, from = new Date()) => new Date(from.getFullYear(), from.getMonth(), from.getDate() + n);
const toDate = (v: string) => (v.length === 10 ? parseDay(v) : new Date(v));
export function longDate(v: string): string { const d = toDate(v); return `${d.getDate()} de ${MONTHS[d.getMonth()]} de ${d.getFullYear()}`; }
export function shortDate(v: string): string { const d = toDate(v); return `${d.getDate()} ${MONTHS[d.getMonth()]!.slice(0, 3)}`; }
export const time = (v: string) => { const d = new Date(v); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
export function relative(v: string, now = new Date()): string {
  const min = Math.floor((now.getTime() - new Date(v).getTime()) / 60000);
  if (min < 1) return 'ahora';
  if (min < 60) return `hace ${min} min`;
  if (min < 1440) return `hace ${Math.floor(min / 60)} h`;
  if (min < 10080) return `hace ${Math.floor(min / 1440)} d`;
  return shortDate(v);
}
export const monthLabel = (ym: string) => MONTHS[Number(ym.slice(5)) - 1]!.slice(0, 3);
export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export const initials = (name: string) => name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('');
/** "$25.000" → 25000 */
export const digits = (s: string) => Number(s.replace(/\D/g, '')) || 0;
