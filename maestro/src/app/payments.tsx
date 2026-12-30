import { router } from 'expo-router';
import { View } from 'react-native';
import { useDashboard } from '@/api/professional-account';
import { useMyPayments } from '@/api/work';
import { BarChart, Badge, Card, EmptyState, ErrorState, Screen, SkeletonList, Stat, Text } from '@/components/ui';
import { paymentStatus, settlementStatus, type Tone } from '@/lib/domain';
import { longDate, money, monthLabel } from '@/lib/format';
import { useUser } from '@/store/session';
import { space } from '@/theme';

function Item({ title, sub, amount, status, onPress, sandbox }: { title: string; sub: string; amount: number; status: { label: string; tone: Tone }; onPress: () => void; sandbox: boolean }) {
  return <Card label={title} onPress={onPress}><View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space.sm }}><Text variant="strong" style={{ flex: 1 }}>{title}</Text><Text variant="strong">{money(amount)}</Text></View><Text variant="caption">{sub}</Text><View style={{ flexDirection: 'row', gap: 6 }}><Badge {...status} />{sandbox ? <Badge label="Prueba" tone="warning" /> : null}</View></Card>;
}
function Income() {
  const { data } = useDashboard();
  if (!data) return null;
  return <><View style={{ flexDirection: 'row', gap: space.sm }}><Stat label="Recibido este mes" value={money(data.income_month)} /><Stat label="Por recibir" value={money(data.income_pending)} /></View><Card><BarChart title="Ingresos netos" format={money} data={data.series.map((s) => ({ label: monthLabel(s.month), value: s.net }))} /></Card></>;
}
export default function Payments() {
  const u = useUser();
  const { data, isPending, isError, refetch } = useMyPayments();
  const pro = u.role === 'professional';
  const empty = data && data.payments.length + data.payouts.length === 0;
  return <Screen back title={pro ? 'Ingresos y pagos' : 'Pagos'} onRefresh={refetch}>{pro ? <Income /> : null}
    {isPending ? <SkeletonList /> : isError ? <ErrorState onRetry={() => void refetch()} /> : empty ? <EmptyState icon="credit-card-outline" title="Sin movimientos" body={pro ? 'Tus pagos aparecerán cuando los clientes aprueben tus trabajos.' : 'Aquí verás tus pagos y comprobantes.'} />
      : <View style={{ gap: space.sm }}>{data.payments.map((p) => <Item key={p.id} title={p.bookings.service_name} sub={`${p.bookings.professional_name} · ${longDate(p.approved_at ?? p.created_at)}`} amount={p.amount} status={paymentStatus[p.status]} sandbox={p.provider === 'sandbox'} onPress={() => router.push({ pathname: '/receipt/[id]', params: { id: p.id } })} />)}
        {data.payouts.map((p) => <Item key={p.id} title={p.bookings.service_name} sub={`${p.bookings.client_name} · comisión ${money(p.commission)} · ${longDate(p.completed_at ?? p.created_at)}`} amount={p.net} status={settlementStatus[p.status]} sandbox={p.provider === 'sandbox'} onPress={() => router.push({ pathname: '/booking/[id]', params: { id: p.booking_id } })} />)}</View>}</Screen>;
}
