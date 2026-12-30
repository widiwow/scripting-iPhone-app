# MAESTRO

Marketplace chileno de servicios para el hogar: clientes que solicitan y comparan presupuestos, profesionales con identidad y credenciales revisadas por separado, y un panel de administración auditado.

App en React Native (Expo) para iOS y Android, con una versión web para desarrollo. Backend en Supabase.

> **Estado:** funciona de punta a punta en local, con pagos de **prueba**. No está lista para cobrar dinero real. Lo que falta está en [Antes de producción](#antes-de-producción).

## Instalar

Requisitos: Node 22 o superior y Docker en ejecución.

```bash
cd maestro
npm install

# 1. Secretos del backend local
cp supabase/functions/.env.example supabase/functions/.env
#    Completa SANDBOX_WEBHOOK_SECRET y CRON_SECRET (openssl rand -hex 32)
#    y pon ALLOW_SANDBOX_PAYMENTS=true

# 2. Base de datos, autenticación, archivos y funciones. Aplica migraciones y datos demo.
npm run db:start

# 3. Configuración de la app
cp .env.example .env
#    EXPO_PUBLIC_SUPABASE_KEY = "Publishable key" que muestra `npx supabase status`
```

Si la descarga de imágenes falla por límite de `public.ecr.aws`, antepón `SUPABASE_INTERNAL_IMAGE_REGISTRY=docker.io`.

## Ejecutar

```bash
npm run web        # navegador
npm run ios        # simulador (macOS con Xcode)
npm run android    # emulador (Android Studio)
```

En un teléfono físico, `127.0.0.1` es el propio teléfono: usa la IP de tu computador en `EXPO_PUBLIC_SUPABASE_URL`. Las notificaciones push requieren una compilación de desarrollo, no Expo Go.

Los correos locales (confirmación, recuperación) se ven en <http://127.0.0.1:54324>.

### Cuentas demo

Contraseña de todas: `Maestro.2026`

| Correo | Rol |
|---|---|
| `cliente@maestro.test`, `cliente2@maestro.test` | Cliente |
| `pro1@maestro.test` … `pro12@maestro.test` | Profesional |
| `admin@maestro.test` | Administración |

Son personas ficticias y la app las rotula como demostración en cada tarjeta, perfil y certificación. Solo existen en `supabase/seed.sql`, que **no** debe ejecutarse en producción.

## Probar

| Comando | Qué revisa |
|---|---|
| `npm run typecheck` · `npm run lint` | Tipos y estilo |
| `npm run test:unit` | RUT, teléfono, formatos, firmas de webhooks, y que las acciones de la interfaz coincidan con la máquina de estados de la base |
| `npm run test:integration` | Acceso por rol, dirección privada, pagos, idempotencia, disputas y cada consulta de la app, contra Supabase local |
| `npm run build:web && npm run e2e` | Recorridos completos en un navegador. `E2E_ONLY=disputa` ejecuta solo el de alta de profesional y disputa |

Integración y E2E necesitan `npm run db:start`. No los ejecutes a la vez: comparten la base. E2E usa Playwright: `npm i -D playwright && npx playwright install chromium`. Dejan datos de prueba; `npm run db:reset` los borra (**borra toda la base local**).

## Publicar

1. Crea un proyecto en Supabase, luego `npx supabase link` y `npx supabase db push`. No agregues `--include-seed`.
2. `npx supabase secrets set --env-file <archivo de producción>`. Sin `ALLOW_SANDBOX_PAYMENTS`, el pago de prueba queda desactivado.
3. `npx supabase functions deploy`.
4. En Authentication configura el servidor SMTP y copia las plantillas de `supabase/templates`: la app usa códigos de 6 dígitos, no enlaces.
5. Crea tu cuenta desde la app y conviértela en la primera administradora desde el editor SQL:
   ```sql
   update public.users set role = 'admin' where email = 'tu-correo@ejemplo.cl';
   ```
6. Programa dos tareas con el encabezado `x-cron-secret: <CRON_SECRET>` y método POST (Supabase → Integrations → Cron):
   - `/functions/v1/send-push`, cada minuto.
   - `/functions/v1/process-settlements`, cada 5 minutos.

   La limpieza horaria (`run_maintenance`) la programa la migración si hay `pg_cron`.
7. `npx eas-cli init` y `npx eas-cli build`. Copia el identificador en `EXPO_PUBLIC_EAS_PROJECT_ID`.

## Antes de producción

| Falta | Qué hacer |
|---|---|
| Pagos reales | Contrato y credenciales de Mercado Pago. Ver [docs/PAGOS.md](docs/PAGOS.md) |
| Transferencia al profesional | Hoy es manual y queda registrada. Depende del contrato con el proveedor |
| Revisión legal | Términos y privacidad son borradores. Ver [docs/LEGAL.md](docs/LEGAL.md) |
| Alcance de licencias SEC | Validar cada clase con la SEC. Ver [docs/LEGAL.md](docs/LEGAL.md) |
| SMS | Proveedor (Twilio u otro) en Authentication → Phone. Mientras tanto la app avisa que no está habilitado |
| Push | Proyecto EAS y credenciales APNs/FCM. El envío está escrito, sin probar en un dispositivo |
| Mapa en Android | `GOOGLE_MAPS_ANDROID_API_KEY`. iOS usa Apple Maps; la web muestra un radar por comuna |
| Dispositivos | Los paquetes JavaScript de iOS y Android compilan, pero falta probar la app instalada |

## Más documentación

[Arquitectura](docs/ARQUITECTURA.md) · [Seguridad](docs/SEGURIDAD.md) · [Pagos](docs/PAGOS.md) · [Legal](docs/LEGAL.md)
