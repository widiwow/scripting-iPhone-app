// Contrato común de proveedores de pago. Agregar uno nuevo = implementar esta interfaz.
import { functionUrl, PublicError } from './http.ts';
import { verifyMercadoPagoSignature, verifySandboxSignature } from './signature.ts';

export type Provider = 'sandbox' | 'mercadopago';
export type PaymentStatus = 'pending' | 'approved' | 'rejected' | 'cancelled' | 'charged_back';
export interface PaymentEvent {
  eventId: string; paymentId: string; externalId: string; status: PaymentStatus;
  amount: number; currency: string; payload: Record<string, unknown>;
}
export interface SettlementResult { status: 'completed' | 'failed' | 'manual_required'; ref?: string; error?: string }
export interface Settlement { kind: 'refund' | 'payout'; id: string; external_payment_id: string; amount: number; payment_amount: number }
interface PaymentProvider {
  createCheckout(p: { id: string; amount: number; title: string; bookingId: string; key: string }): Promise<string | null>;
  /** null = notificación válida que no interesa; lanza si la firma no es correcta. */
  parseWebhook(req: Request, body: string): Promise<PaymentEvent | null>;
  settle(s: Settlement): Promise<SettlementResult>;
}

export const sandboxEnabled = () => Deno.env.get('ALLOW_SANDBOX_PAYMENTS') === 'true';

const sandbox: PaymentProvider = {
  async createCheckout() {
    if (!sandboxEnabled()) throw new PublicError('Los pagos de prueba están desactivados.', 503);
    return null; // La propia app muestra la pantalla de prueba.
  },
  async parseWebhook(req, body) {
    const secret = Deno.env.get('SANDBOX_WEBHOOK_SECRET') ?? '';
    if (!sandboxEnabled() || !(await verifySandboxSignature(secret, req.headers.get('x-signature'), body))) {
      throw new PublicError('Firma no válida.', 401);
    }
    const e = JSON.parse(body);
    return { eventId: e.event_id, paymentId: e.payment_id, externalId: e.external_id, status: e.status, amount: e.amount, currency: e.currency, payload: { sandbox: true } };
  },
  async settle(s) {
    if (!sandboxEnabled()) return { status: 'failed', error: 'Sandbox desactivado' };
    return { status: 'completed', ref: `sandbox_${s.kind}_${s.id}` };
  },
};

const MP_API = 'https://api.mercadopago.com';
const mpStatus: Record<string, PaymentStatus> = {
  approved: 'approved', rejected: 'rejected', cancelled: 'cancelled', charged_back: 'charged_back',
  pending: 'pending', in_process: 'pending', authorized: 'pending', in_mediation: 'pending',
};
async function mp(path: string, init: { method?: string; body?: unknown; key?: string } = {}) {
  const token = Deno.env.get('MERCADOPAGO_ACCESS_TOKEN');
  if (!token) throw new PublicError('Mercado Pago no está configurado.', 503);
  const res = await fetch(MP_API + path, {
    method: init.method ?? 'GET',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', ...(init.key ? { 'X-Idempotency-Key': init.key } : {}) },
    body: init.body ? JSON.stringify(init.body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Mercado Pago ${res.status}: ${data?.message ?? 'error'}`);
  return data;
}

const mercadopago: PaymentProvider = {
  async createCheckout(p) {
    const back = `${Deno.env.get('APP_RETURN_URL') ?? 'maestro://booking'}/${p.bookingId}`;
    const pref = await mp('/checkout/preferences', {
      method: 'POST', key: p.key,
      body: {
        items: [{ id: p.id, title: p.title, quantity: 1, currency_id: 'CLP', unit_price: p.amount }],
        external_reference: p.id,
        notification_url: functionUrl('payment-webhook') + '?provider=mercadopago',
        back_urls: { success: back, pending: back, failure: back },
      },
    });
    return pref.init_point;
  },
  async parseWebhook(req, body) {
    const url = new URL(req.url);
    const event = body ? JSON.parse(body) : {};
    const dataId = url.searchParams.get('data.id');
    const ok = await verifyMercadoPagoSignature(
      Deno.env.get('MERCADOPAGO_WEBHOOK_SECRET') ?? '', req.headers.get('x-signature'), req.headers.get('x-request-id'), dataId);
    if (!ok) throw new PublicError('Firma no válida.', 401);
    if ((event.type ?? url.searchParams.get('type')) !== 'payment' || !dataId) return null;
    // El aviso solo dispara la consulta: el estado y el monto se leen siempre desde la API.
    const pay = await mp(`/v1/payments/${encodeURIComponent(dataId)}`);
    const status = mpStatus[pay.status];
    if (!status || !pay.external_reference) return null;
    return {
      eventId: `${pay.id}:${pay.status}`, paymentId: pay.external_reference, externalId: String(pay.id), status,
      amount: pay.transaction_amount, currency: pay.currency_id, payload: { status_detail: pay.status_detail, method: pay.payment_type_id },
    };
  },
  async settle(s) {
    if (s.kind === 'payout') {
      // Dividir o transferir fondos a terceros depende del contrato con el proveedor.
      // Hasta tenerlo, administración transfiere y registra la referencia.
      return { status: 'manual_required', error: 'Transferencia manual: el proveedor no tiene liberación automática habilitada.' };
    }
    try {
      const r = await mp(`/v1/payments/${s.external_payment_id}/refunds`, {
        method: 'POST', key: s.id, body: s.amount < s.payment_amount ? { amount: s.amount } : {},
      });
      return { status: 'completed', ref: String(r.id) };
    } catch (e) {
      return { status: 'failed', error: e instanceof Error ? e.message : 'Error desconocido' };
    }
  },
};

export const providers: Record<Provider, PaymentProvider> = { sandbox, mercadopago };
