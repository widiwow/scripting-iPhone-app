# Seguridad

## Quién ve qué

| Dato | Acceso |
|---|---|
| Dirección del cliente | El cliente. El profesional contratado, desde que el pago se confirma hasta que el trabajo se cierra. Administración, para resolver disputas |
| Dirección del profesional | No se solicita. Solo se muestra su comuna |
| Correo y teléfono | La propia persona y administración |
| Cédula, selfie y certificados | Quien los subió y administración, con enlaces que vencen en 10 minutos |
| Mensajes y sus imágenes | Participantes de la conversación |
| Presupuestos | El cliente y quien lo emitió. Los competidores no se ven entre sí |

## Controles

- RLS en las tablas y archivos privados por omisión.
- Las funciones con privilegios fijan `search_path` y validan `auth.uid()`.
- Registrarse como administración no es posible: el rol se asigna en la base.
- **Subir un documento no verifica nada.** Cada aprobación la hace una persona y queda en auditoría. Un RUT solo puede estar verificado en una cuenta.
- Los servicios regulados exigen una credencial SEC aprobada y vigente. La base lo comprueba, no la app.
- Toda acción administrativa escribe en `audit_logs`, visible en Administración → Auditoría.
- En el teléfono, la sesión se guarda en el almacén seguro del sistema.

## Secretos

`EXPO_PUBLIC_*` viaja dentro de la app y es público. La clave `secret`/`service_role`, el token de Mercado Pago y las firmas van solo en los secretos de Supabase. Los archivos `.env` están excluidos de git.

## Pendiente

- Segundo factor para administración (Supabase lo admite; falta la pantalla).
- CAPTCHA y límites de intentos ajustados al tráfico real.
- Prueba de penetración independiente antes de operar con dinero.
- Plazo de borrado de documentos de identidad, a definir con asesoría legal.
