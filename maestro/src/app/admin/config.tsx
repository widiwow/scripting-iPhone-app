import { useState } from 'react';
import { View } from 'react-native';
import { useSaveSettings } from '@/api/admin';
import { useSettings } from '@/api/catalog';
import { ask, Button, Card, Chip, Input, Line, MoneyInput, Notice, Screen, Section, SkeletonList } from '@/components/ui';
import { money } from '@/lib/format';
import type { Tables } from '@/types/database';
import { space } from '@/theme';

export default function Config() {
  const { data } = useSettings();
  return <Screen wide back title="Configuración">{data ? <Form key={data.updated_at} s={data} /> : <SkeletonList />}</Screen>;
}
function Form({ s }: { s: Tables<'platform_settings'> }) {
  const save = useSaveSettings();
  const [rate, setRate] = useState(String(+(s.commission_rate * 100).toFixed(2)).replace('.', ','));
  const [fixed, setFixed] = useState(s.commission_fixed);
  const [provider, setProvider] = useState(s.payment_provider);
  const n = Number(rate.replace(',', '.')) / 100;
  const bad = !(n >= 0 && n <= 0.5) || !rate.trim();
  const fee = Math.min(100000, Math.round(100000 * (bad ? 0 : n)) + fixed);
  const submit = async () => {
    if (provider !== s.payment_provider && (await ask({ title: 'Cambiar proveedor de pagos', body: provider === 'mercadopago' ? 'Los próximos pagos moverán dinero real. Confirma que el contrato, las credenciales y el webhook están configurados.' : 'Los próximos pagos serán de prueba.', confirm: 'Cambiar', danger: true })) === null) return;
    save.mutate({ rate: n, fixed, provider });
  };
  return <><Section title="Comisión"><Input label="Porcentaje (%)" keyboardType="decimal-pad" value={rate} onChangeText={setRate} error={bad ? 'Entre 0 y 50' : undefined} /><MoneyInput label="Monto fijo por contratación" value={fixed} onChange={setFixed} /><Card><Line label="Ejemplo: trabajo de" value={money(100000)} /><Line label="Comisión" value={money(fee)} /><Line strong label="Recibe el profesional" value={money(100000 - fee)} /></Card><Notice>Se aplica a presupuestos que se acepten desde ahora. Las contrataciones existentes conservan su comisión.</Notice></Section>
    <Section title="Proveedor de pagos"><View style={{ flexDirection: 'row', gap: space.sm }}><Chip label="Sandbox (prueba)" selected={provider === 'sandbox'} onPress={() => setProvider('sandbox')} /><Chip label="Mercado Pago" selected={provider === 'mercadopago'} onPress={() => setProvider('mercadopago')} /></View>{provider === 'mercadopago' ? <Notice tone="warning" icon="alert-outline">Requiere credenciales en el servidor. La liberación al profesional se registra como transferencia manual hasta contratar pagos a terceros.</Notice> : null}</Section>
    <Button title="Guardar" disabled={bad || fixed > 100000} loading={save.isPending} onPress={() => void submit()} /></>;
}
