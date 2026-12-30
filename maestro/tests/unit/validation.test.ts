import { describe, expect, it } from 'vitest';
import { cleanRut, isValidRut, normalizePhone, password, quotationSchema, signUpSchema } from '@/lib/validation';

describe('RUT', () => {
  it('acepta dígito verificador numérico, K y 0', () => {
    expect(cleanRut('12.345.678-5')).toBe('12345678-5');
    expect(isValidRut('12.345.678-5')).toBe(true);
    expect(isValidRut('11.111.111-1')).toBe(true);
    expect(isValidRut('012345678-5')).toBe(true);
  });
  it('por cada cuerpo hay exactamente un dígito válido', () => {
    const seen = new Set<string>();
    for (let body = 15000000; body < 15000060; body++) {
      const valid = [...'0123456789K'].filter((dv) => isValidRut(`${body}-${dv}`));
      expect(valid).toHaveLength(1); seen.add(valid[0]!);
    }
    expect(seen).toContain('K'); expect(seen).toContain('0');
  });
  it('rechaza dígito incorrecto, vacío y texto', () => { for (const v of ['12.345.678-9', '', 'hola', '1-9']) expect(isValidRut(v)).toBe(false); });
});
describe('teléfono', () => {
  it('normaliza formatos chilenos', () => { for (const v of ['9 1234 5678', '+56 9 1234 5678', '56912345678']) expect(normalizePhone(v)).toBe('+56912345678'); });
  it('rechaza fijos, incompletos y extranjeros', () => { for (const v of ['2 2345 6789', '9 1234 567', '+54 9 1234 5678', '']) expect(normalizePhone(v)).toBeNull(); });
});
describe('formularios', () => {
  const base = { first_name: 'Ana', last_name: 'Díaz', email: ' ANA@Correo.CL ', phone: '912345678', password: 'segura123', region_id: 13, commune_id: 1, terms: true };
  it('normaliza el correo', () => expect(signUpSchema.parse(base).email).toBe('ana@correo.cl'));
  it('exige aceptar los términos', () => expect(signUpSchema.safeParse({ ...base, terms: false }).success).toBe(false));
  it('exige letras y números en la contraseña', () => { expect(password.safeParse('12345678').success).toBe(false); expect(password.safeParse('abcdefgh').success).toBe(false); });
  it('valida el presupuesto', () => {
    const q = { description: 'Cambio de llave de paso', labor: 30000, materials: 0, extras: 0, estimated_date: '2027-01-10', hours: '1,5', conditions: '', valid_until: '2027-01-05' };
    expect(quotationSchema.safeParse(q).success).toBe(true);
    expect(quotationSchema.safeParse({ ...q, labor: 500 }).success).toBe(false);
    expect(quotationSchema.safeParse({ ...q, labor: -1 }).success).toBe(false);
    expect(quotationSchema.safeParse({ ...q, hours: 'dos' }).success).toBe(false);
  });
});
