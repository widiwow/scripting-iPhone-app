import { z } from 'zod';

export function cleanRut(value: string): string {
  const raw = value.toUpperCase().replace(/[^0-9K]/g, '').replace(/^0+/, '');
  return raw.length < 2 ? raw : `${raw.slice(0, -1)}-${raw.slice(-1)}`;
}
export function isValidRut(value: string): boolean {
  const rut = cleanRut(value);
  if (!/^\d{7,8}-[\dK]$/.test(rut)) return false;
  const [body, dv] = rut.split('-') as [string, string];
  let sum = 0, factor = 2;
  for (const digit of [...body].reverse()) { sum += Number(digit) * factor; factor = factor === 7 ? 2 : factor + 1; }
  const expected = 11 - (sum % 11);
  return dv === (expected === 11 ? '0' : expected === 10 ? 'K' : String(expected));
}
/** Acepta "9 1234 5678", "+56 9…", "569…" y devuelve +569XXXXXXXX o null. */
export function normalizePhone(value: string): string | null {
  const m = /^(?:56)?(9\d{8})$/.exec(value.replace(/\D/g, ''));
  return m ? `+56${m[1]}` : null;
}

const name = (label: string) => z.string().trim().min(2, `Ingresa tu ${label}`).max(60, 'Es demasiado largo');
export const email = z.string().trim().toLowerCase().pipe(z.email('Ingresa un correo válido'));
export const password = z.string().min(8, 'Mínimo 8 caracteres').regex(/[A-Za-z]/, 'Incluye al menos una letra').regex(/\d/, 'Incluye al menos un número');
export const phone = z.string().refine((v) => normalizePhone(v) !== null, 'Ingresa un celular chileno, por ejemplo 9 1234 5678');

export const signInSchema = z.object({ email, password: z.string().min(1, 'Ingresa tu contraseña') });
export const signUpSchema = z.object({
  first_name: name('nombre'), last_name: name('apellido'), email, phone, password,
  region_id: z.number({ error: 'Selecciona tu región' }), commune_id: z.number({ error: 'Selecciona tu comuna' }),
  terms: z.literal(true, { error: 'Debes aceptar los términos y la política de privacidad' }),
});
export const accountSchema = z.object({ first_name: name('nombre'), last_name: name('apellido'), phone, commune_id: z.number({ error: 'Selecciona tu comuna' }), default_address: z.string().max(200) });

const amount = z.number().int().min(0, 'Monto no válido').max(50_000_000, 'Monto demasiado alto');
export const requestSchema = z.object({
  category_id: z.number({ error: 'Selecciona una categoría' }), service_id: z.number({ error: 'Selecciona el tipo de trabajo' }),
  description: z.string().trim().min(10, 'Cuéntanos un poco más (mínimo 10 caracteres)').max(2000),
  commune_id: z.number({ error: 'Selecciona la comuna' }), address: z.string().trim().min(3, 'Ingresa la dirección').max(200),
  desired_date: z.string().nullable(), urgency: z.enum(['flexible', 'this_week', 'urgent']),
});
export const quotationSchema = z.object({
  description: z.string().trim().min(10, 'Describe el trabajo (mínimo 10 caracteres)').max(2000),
  labor: amount, materials: amount, extras: amount,
  estimated_date: z.string({ error: 'Selecciona la fecha' }).min(1, 'Selecciona la fecha'),
  hours: z.string().refine((v) => { const n = Number(v.replace(',', '.')); return n > 0 && n <= 2000; }, 'Ingresa las horas estimadas'),
  conditions: z.string().trim().max(1000), valid_until: z.string({ error: 'Selecciona la vigencia' }).min(1, 'Selecciona la vigencia'),
}).refine((v) => v.labor + v.materials + v.extras >= 1000, { path: ['labor'], message: 'El total debe ser al menos $1.000' });
