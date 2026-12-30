# Pendientes legales

Este documento enumera qué validar. No es asesoría legal.

## Textos

Los términos y la política de privacidad de `src/lib/legal.ts` son **borradores**, y la app los rotula así. Al aprobarlos, cambia `LEGAL_VERSION`: cada registro guarda la versión aceptada.

Un abogado debería revisar: responsabilidad de la plataforma, derecho de retracto y Ley del Consumidor (19.496), relación con los profesionales, disputas y tratamiento de documentos de identidad.

## Datos personales

La Ley 21.719 modifica la 19.628 y su entrada en vigencia está fijada para el 1 de diciembre de 2026. Al investigar apareció una mención a un proyecto para postergarla: **confirma la fecha vigente**.

Implementado: consentimiento con versión, acceso y descarga de datos, rectificación, eliminación de cuenta, ubicación que no se almacena.
Por definir: base de licitud por tratamiento, plazos de conservación, encargado de datos, contratos con proveedores y transferencia internacional (Supabase aloja fuera de Chile).

- [Ley 21.719, BCN](https://www.bcn.cl/balance-legislativo/detalle/ficha_LEY_21719_2024-12-13)

## Licencias SEC

La app distingue las clases A a D de electricidad y 1 a 3 de gas. Las fuentes consultadas **no coinciden en los límites de potencia** por clase, por eso la app los describe sin cifras y muestra solo un alcance general.

Valida con la SEC el alcance de cada clase y qué servicios del catálogo exigen licencia. Los datos se corrigen en `credential_types` y `service_credential_requirements`, sin publicar una nueva versión de la app.

No hay una consulta automática a la SEC: quien revisa contrasta el número en el buscador oficial.

- [Instalador eléctrico, ChileAtiende](https://www.chileatiende.gob.cl/fichas/2662-licencia-de-instalador-electrico) · [Reglamento, DS 92](https://www.bcn.cl/leychile/navegar?idNorma=9058)
- [Instalador de gas, ChileAtiende](https://www.chileatiende.gob.cl/fichas/2641-licencia-de-instalador-de-gas) · [Reglamento](https://www.bcn.cl/leychile/navegar?idNorma=10739)
