const known: [RegExp, string][] = [
  [/invalid login credentials/i, 'Correo o contraseña incorrectos.'],
  [/email not confirmed/i, 'Debes confirmar tu correo antes de ingresar.'],
  [/already registered|already been registered/i, 'Ya existe una cuenta con estos datos.'],
  [/token has expired or is invalid|otp/i, 'El código no es válido o venció.'],
  [/password should/i, 'La contraseña debe tener al menos 8 caracteres, con letras y números.'],
  [/different from the old/i, 'La nueva contraseña debe ser distinta de la anterior.'],
  [/rate limit|too many|security purposes/i, 'Demasiados intentos. Espera un momento e inténtalo de nuevo.'],
  [/failed to fetch|network request failed|fetch failed/i, 'Sin conexión. Revisa tu internet e inténtalo de nuevo.'],
  [/unsupported phone provider|sms|phone provider/i, 'La verificación por SMS aún no está habilitada.'],
  [/identity_rut_unique/i, 'Ese RUT ya está verificado en otra cuenta. Rechaza la solicitud o revisa ambas cuentas.'],
  [/duplicate key/i, 'Ese registro ya existe.'],
  [/violates check constraint|invalid input|out of range/i, 'Revisa los datos ingresados.'],
  [/permission denied|row-level security/i, 'No tienes permiso para realizar esta acción.'],
  [/jwt/i, 'Tu sesión expiró. Vuelve a ingresar.'],
];
/** Mensaje apto para mostrar. Los errores propios del backend ya vienen redactados en español. */
export function errorMessage(e: unknown): string {
  const message = e && typeof e === 'object' && 'message' in e ? String(e.message) : '';
  for (const [pattern, text] of known) if (pattern.test(message)) return text;
  return /[.?!]$/.test(message) && !/[_{}<>]/.test(message) ? message : 'Ocurrió un error inesperado. Inténtalo nuevamente.';
}
