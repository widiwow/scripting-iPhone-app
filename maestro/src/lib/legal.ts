// BORRADORES. Requieren revisión de un abogado antes de producción (ver docs/LEGAL.md).
export const LEGAL_VERSION = '2026-01-borrador';
export interface LegalDoc { title: string; sections: [string, string][] }
export const legal: Record<'terms' | 'privacy', LegalDoc> = {
  terms: { title: 'Términos de uso', sections: [
    ['Qué es MAESTRO', 'MAESTRO es una plataforma que conecta a personas que necesitan servicios para el hogar con profesionales independientes. El contrato por el servicio se celebra entre el cliente y el profesional.'],
    ['Verificaciones', 'La insignia de identidad indica que revisamos un documento de identidad. La de certificación indica que revisamos una credencial específica. Ninguna garantiza el resultado de un trabajo. Los trabajos eléctricos y de gas exigen licencia SEC vigente.'],
    ['Presupuestos y contratación', 'El presupuesto aceptado define el alcance, el precio y las condiciones. Todo cambio debe acordarse mediante un nuevo presupuesto dentro de la aplicación.'],
    ['Pagos', 'Los pagos se procesan por un proveedor externo; MAESTRO no almacena datos de tarjetas. El pago al profesional se solicita cuando el cliente confirma el trabajo y su plazo depende de las condiciones del proveedor. Mientras la aplicación indique "modo de prueba", no se mueve dinero real.'],
    ['Comisión', 'MAESTRO cobra al profesional una comisión que se informa antes de enviar cada presupuesto y queda fija al aceptarse.'],
    ['Cancelaciones y disputas', 'Puedes cancelar antes de que el profesional esté en camino. Si hay un problema, abre una disputa: el pago queda detenido hasta que administración revise los antecedentes de ambas partes. Esto no limita los derechos que te reconoce la Ley 19.496 sobre protección de los consumidores.'],
    ['Conducta', 'No se permite suplantar identidades, falsificar credenciales, manipular reseñas ni acosar a otras personas. El incumplimiento puede significar la suspensión de la cuenta.'],
  ] },
  privacy: { title: 'Política de privacidad', sections: [
    ['Qué datos tratamos', 'Datos de cuenta (nombre, correo, teléfono, comuna), contenido que publicas (solicitudes, fotografías, mensajes, reseñas), historial de contrataciones y pagos. A los profesionales les pedimos además documentos de identidad y certificados.'],
    ['Para qué', 'Para prestar el servicio, verificar identidades y credenciales, prevenir fraudes, resolver disputas y cumplir obligaciones legales. No vendemos tus datos.'],
    ['Quién los ve', 'Tu dirección exacta solo se muestra al profesional contratado, una vez confirmado el pago y mientras dure el trabajo. Los documentos de verificación solo los ve el equipo de administración. Tu correo y teléfono no se muestran a la otra parte.'],
    ['Ubicación', 'Si lo autorizas, usamos tu ubicación solo para sugerir tu comuna. No guardamos las coordenadas.'],
    ['Conservación', 'Conservamos los registros de contratación y pago durante el plazo que exige la ley. Al eliminar tu cuenta borramos o anonimizamos el resto.'],
    ['Tus derechos', 'Puedes acceder, rectificar, descargar y suprimir tus datos desde Perfil → Privacidad y seguridad, u oponerte a un tratamiento escribiéndonos, conforme a la Ley 19.628 y sus modificaciones introducidas por la Ley 21.719.'],
  ] },
};
