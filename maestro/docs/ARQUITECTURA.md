# Arquitectura

```
App (Expo Router)
  ├─ lee ──────────► PostgREST + RLS ─────────┐
  ├─ escribe ──────► funciones SQL (RPC) ─────┤ PostgreSQL
  ├─ tiempo real ◄── mensajes, avisos, estados┘     ▲
  └─ pagos ────────► Edge Functions ── proveedor ───┘ webhook firmado
```

## Reglas

- **Lecturas con RLS, escrituras sensibles con funciones.** Aceptar un presupuesto, cambiar un estado o resolver una disputa se hace en una función SQL que valida quién llama y en qué estado está todo, dentro de una transacción.
- **La interfaz no decide permisos.** Oculta lo que no corresponde; la base lo rechaza igual.
- **Los estados son datos.** `booking_transitions` define qué rol puede pasar de qué estado a cuál, y cada cambio deja una fila en `booking_events`. Una prueba compara esa tabla con los botones de la app.

## Carpetas

| Ruta | Contenido |
|---|---|
| `src/app` | Pantallas. `client`, `work` + `pro` (profesional) y `admin`; el resto es compartido |
| `src/api` | Consultas y acciones (TanStack Query). Único lugar que habla con Supabase, salvo sesión y archivos |
| `src/components`, `src/theme` | Componentes propios, colores y tipografía, claro y oscuro |
| `src/lib` | Lógica sin interfaz: validación, formatos, dominio, errores |
| `supabase/migrations` | Esquema, permisos, funciones y catálogo, en orden |
| `supabase/functions` | Pagos, liquidaciones, push y eliminación de cuenta |

## Camino de una contratación

`Pago pendiente → Pago confirmado → Programado → En camino → Iniciado → Finalizado → Pendiente de aprobación → Liberación en proceso → Pago liberado`

Desvíos: `Cancelado` (sin pago), `Reembolso en proceso → Reembolsado` y `Disputa abierta`, que detiene la liberación hasta que administración decide.

## Decisiones

| Decisión | Motivo |
|---|---|
| Supabase en vez de un backend propio | La lógica crítica queda junto a los datos y con transacciones. Se puede migrar: es PostgreSQL |
| Estilos propios en vez de NativeWind | Menos dependencias sujetas a cada versión de Expo |
| Distancia por centro de comuna | Permite buscar por cercanía sin guardar ni mostrar la dirección del profesional |
| La comisión se fija al aceptar | Cambiarla después no altera contrataciones existentes |
| El plan premium existe, pero inactivo | El modelo está previsto; no hay cobro de suscripciones implementado |

Tras cambiar el esquema, ejecuta `npm run db:types`.
