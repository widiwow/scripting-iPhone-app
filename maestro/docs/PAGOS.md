# Pagos

## Cómo funciona

1. El cliente pide pagar. `create-payment` toma el monto **de la base**, nunca de la app.
2. El proveedor cobra en su propia página. MAESTRO no ve ni guarda datos de tarjetas.
3. El proveedor avisa a `payment-webhook`. Se comprueban la firma, el monto y la moneda.
4. Solo ese aviso confirma el pago. Lo que diga la app se ignora.

Un aviso repetido no se aplica dos veces. Un monto distinto queda en revisión. Un pago que llega para una contratación cancelada se reembolsa.

## Modo de prueba

Activo por omisión en local. Emite un aviso firmado por el mismo webhook, así que recorre el camino real sin mover dinero. La app lo rotula como prueba en el pago, la contratación y el comprobante. Sin `ALLOW_SANDBOX_PAYMENTS=true` no responde.

## Qué falta para Mercado Pago

La integración está escrita con su documentación, pero **no se ha probado contra la API real**: requiere credenciales.

1. Crea la aplicación en Mercado Pago Developers (Chile).
2. Carga `MERCADOPAGO_ACCESS_TOKEN` y `MERCADOPAGO_WEBHOOK_SECRET` como secretos de Supabase.
3. Registra el webhook `https://<proyecto>.supabase.co/functions/v1/payment-webhook?provider=mercadopago`, evento **Pagos**.
4. Con credenciales de prueba, verifica pago aprobado, rechazado, pendiente, reembolso total y parcial.
5. Elige Mercado Pago en Administración → Configuración.

## Sobre la "custodia"

MAESTRO **no ofrece escrow** y la app no afirma que haya fondos en custodia. "Pago liberado" significa que el cliente aprobó el trabajo y la liquidación quedó registrada.

Con Mercado Pago, la transferencia al profesional queda como *Requiere transferencia*: administración la realiza y anota la referencia. Los reembolsos sí se solicitan por la API.

Antes de recibir dinero por cuenta de terceros, consulta con el proveedor y con asesoría legal y tributaria: retener y transferir fondos puede exigir un producto específico (pagos divididos) o autorizaciones, además de boletas o facturas por la comisión.

## Agregar otro proveedor

Implementa `PaymentProvider` en `supabase/functions/_shared/providers.ts` y agrega su nombre al tipo `payment_provider` en una migración.
