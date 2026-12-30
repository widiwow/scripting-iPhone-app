import { describe, expect, it } from 'vitest';
import { errorMessage } from '@/lib/errors';
import { compactMoney, digits, initials, longDate, money, parseDay, plural, relative, toDay } from '@/lib/format';

describe('formato chileno', () => {
  it('montos', () => { expect(money(25000)).toBe('$25.000'); expect(money(null)).toBe('$0'); expect(compactMoney(1_500_000)).toBe('$1,5 M'); expect(digits('$25.000')).toBe(25000); expect(digits('')).toBe(0); });
  it('un día no se corre por la zona horaria', () => { expect(toDay(parseDay('2027-01-01'))).toBe('2027-01-01'); expect(longDate('2027-01-01')).toBe('1 de enero de 2027'); });
  it('tiempo relativo', () => { const now = new Date('2027-01-01T12:00:00Z'); expect(relative('2027-01-01T11:59:40Z', now)).toBe('ahora'); expect(relative('2027-01-01T10:00:00Z', now)).toBe('hace 2 h'); });
  it('plurales e iniciales', () => { expect(plural(1, 'año')).toBe('1 año'); expect(plural(2, 'profesional', 'profesionales')).toBe('2 profesionales'); expect(initials('Rodrigo Muñoz Pérez')).toBe('RM'); });
});
describe('mensajes de error', () => {
  it('traduce los conocidos', () => { expect(errorMessage({ message: 'Invalid login credentials' })).toBe('Correo o contraseña incorrectos.'); expect(errorMessage(new TypeError('Failed to fetch'))).toMatch(/Sin conexión/); });
  it('muestra los del backend y oculta los técnicos', () => {
    expect(errorMessage({ message: 'El presupuesto ya no está vigente.' })).toBe('El presupuesto ya no está vigente.');
    for (const m of ['relation "users_x" does not exist', 'null value in column', undefined]) expect(errorMessage({ message: m })).toMatch(/error inesperado/);
  });
});
