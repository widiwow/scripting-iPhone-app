import { router, useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { View } from 'react-native';
import { useSettings } from '@/api/catalog';
import { useBooking, useSandboxPayment, useStartPayment, type Terms } from '@/api/work';
import { PriceBreakdown } from '@/components/cards';
import { Button, Card, EmptyState, Icon, Line, Notice, Screen, SkeletonList, Text } from '@/components/ui';
import { money } from '@/lib/format';
import { toast } from '@/store/toast';
import { space } from '@/theme';

export default function Pay() {
  const { booking: id } = useLocalSearchParams<{ booking: string }>();
  const { data: b, isPending, refetch } = useBooking(id);
  const { data: settings } = useSettings();
  const [order, setOrder] = useState<string | null>(null);
  const back = () => router.replace({ pathname: '/booking/[id]', params: { id } });
  const start = useStartPayment(id, (c) => {
    if (c.checkout_url) void WebBrowser.openBrowserAsync(c.checkout_url).then(() => refetch()).then((r) => { if (r.data?.status !== 'payment_pending') back(); else toast('Tu pago se está verificando. Te avisaremos apenas se confirme.', 'info'); });
    else setOrder(c.payment_id);
  });
  const simulate = useSandboxPayment((o) => { if (o === 'approved') { toast('Pago de prueba confirmado'); back(); } else { setOrder(null); toast('El pago de prueba fue rechazado. Puedes reintentar.', 'danger'); } });
  if (isPending) return <Screen back title="Pago"><SkeletonList /></Screen>;
  if (!b || b.status !== 'payment_pending') return <Screen back title="Pago"><EmptyState icon="check-circle-outline" title="No hay un pago pendiente" body="Esta contratación ya fue pagada o cancelada." action="Ver contratación" onAction={back} /></Screen>;
  const sandbox = settings?.payment_provider !== 'mercadopago';
  if (order) return (
    <Screen back title="Pago de prueba"><Notice tone="warning" icon="flask-outline">Esta pantalla reemplaza al proveedor de pagos durante el desarrollo. No ingreses datos de tarjetas: no se cobra nada.</Notice>
      <Card style={{ alignItems: 'center', padding: space.xl }}><Icon name="credit-card-outline" size={36} color="secondary" /><Text variant="display">{money(b.total)}</Text><Text color="textMuted">{b.service_name} · {b.code}</Text></Card>
      <View style={{ gap: space.sm }}><Button testID="simulate-approved" title="Simular pago aprobado" loading={simulate.isPending} onPress={() => simulate.mutate({ payment_id: order, outcome: 'approved' })} /><Button testID="simulate-rejected" variant="secondary" title="Simular pago rechazado" disabled={simulate.isPending} onPress={() => simulate.mutate({ payment_id: order, outcome: 'rejected' })} /></View></Screen>);
  return (
    <Screen back title="Pago" footer={<Button testID="pay" title={sandbox ? 'Continuar al pago de prueba' : `Pagar ${money(b.total)} con Mercado Pago`} loading={start.isPending} disabled={!settings} onPress={() => start.mutate()} />}>
      {sandbox ? <Notice tone="warning" icon="flask-outline">Modo de prueba: no se mueve dinero real.</Notice> : null}
      <Card style={{ gap: space.md }}><Text variant="heading">{b.service_name}</Text><Line label="Profesional" value={b.professional_name} /><PriceBreakdown q={b.terms as unknown as Terms} /></Card>
      <Card><Text variant="strong">Cómo funciona</Text>
        {['El proveedor de pagos procesa el cobro. MAESTRO no recibe ni guarda los datos de tu tarjeta.', 'El pago al profesional se solicita solo después de que confirmes el trabajo.', 'Si hay un problema, abre una disputa antes de confirmar y administración lo revisará.', 'Los plazos de liberación y reembolso dependen de las condiciones del proveedor.'].map((t) => <View key={t} style={{ flexDirection: 'row', gap: space.sm }}><Icon name="check" size={18} color="secondary" /><Text color="textMuted" style={{ flex: 1 }}>{t}</Text></View>)}</Card>
    </Screen>
  );
}
