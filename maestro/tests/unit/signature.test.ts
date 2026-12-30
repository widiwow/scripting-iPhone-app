import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { parseSignatureHeader, safeEqual, verifyMercadoPagoSignature, verifySandboxSignature } from '../../supabase/functions/_shared/signature';

const secret = 'secreto-de-prueba';
const sign = (m: string, s = secret) => createHmac('sha256', s).update(m).digest('hex');

describe('firma del sandbox', () => {
  const now = Date.now(), ts = Math.floor(now / 1000), body = '{"status":"approved"}';
  const header = `ts=${ts},v1=${sign(`${ts}.${body}`)}`;
  it('acepta la firma correcta', async () => expect(await verifySandboxSignature(secret, header, body, now)).toBe(true));
  it('rechaza cuerpo alterado, otra clave, firma vencida y ausente', async () => {
    expect(await verifySandboxSignature(secret, header, body.replace('approved', 'rejected'), now)).toBe(false);
    expect(await verifySandboxSignature('otra', header, body, now)).toBe(false);
    expect(await verifySandboxSignature(secret, header, body, now + 301_000)).toBe(false);
    expect(await verifySandboxSignature(secret, null, body, now)).toBe(false);
    expect(await verifySandboxSignature(secret, `ts=abc,v1=${sign(`abc.${body}`)}`, body, now)).toBe(false);
  });
  it('nunca valida con el secreto sin configurar', async () => expect(await verifySandboxSignature('', `ts=${ts},v1=x`, body, now)).toBe(false));
});
describe('firma de Mercado Pago', () => {
  const v1 = sign('id:abc123;request-id:req-1;ts:1700000000;');
  it('arma el manifiesto documentado con el id en minúsculas', async () => expect(await verifyMercadoPagoSignature(secret, `ts=1700000000,v1=${v1}`, 'req-1', 'ABC123')).toBe(true));
  it('rechaza otro pago, otra solicitud o secreto vacío', async () => {
    expect(await verifyMercadoPagoSignature(secret, `ts=1700000000,v1=${v1}`, 'req-1', 'zzz')).toBe(false);
    expect(await verifyMercadoPagoSignature(secret, `ts=1700000000,v1=${v1}`, 'req-2', 'abc123')).toBe(false);
    expect(await verifyMercadoPagoSignature('', `ts=1700000000,v1=${v1}`, 'req-1', 'abc123')).toBe(false);
  });
});
it('utilidades', () => { expect(parseSignatureHeader('v1=a, ts=1')).toEqual({ ts: '1', v1: 'a' }); expect(parseSignatureHeader('basura')).toBeNull(); expect(safeEqual('ab', 'ab')).toBe(true); expect(safeEqual('ab', 'abc')).toBe(false); });
