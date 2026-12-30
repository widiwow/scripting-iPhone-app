import { useState } from 'react';
import { View } from 'react-native';
import { useAdminFinance, useAdminSettle, useRunSettlement } from '@/api/admin';
import { ask, Badge, Button, Card, Chip, EmptyState, ErrorState, Line, Screen, SkeletonList, Text } from '@/components/ui';
import { paymentStatus, settlementStatus } from '@/lib/domain';
import { longDate, money } from '@/lib/format';
import type { Tables } from '@/types/database';
import { space } from '@/theme';

type Settlement = Pick<Tables<'refunds'>, 'id' | 'booking_id' | 'status' | 'provider' | 'external_ref' | 'last_error' | 'created_at'>;
function Actions({ s, kind }: { s: Settlement; kind: 'payout' | 'refund' }) {
  const settle = useAdminSettle();
  const run = useRunSettlement();
  if (s.status === 'pending') return <Button small variant="secondary" title="Procesar ahora" loading={run.isPending} onPress={() => run.mutate(s.booking_id)} />;
  if (s.status === 'failed') return <Button small title="Reintentar" loading={settle.isPending} onPress={() => settle.mutate({ kind, id: s.id, booking: s.booking_id, action: 'retry' })} />;
  if (s.status === 'manual_required') return <Button small title="Registrar transferencia" loading={settle.isPending} onPress={() => void ask({ title: 'Registrar transferencia', body: 'Hazlo solo después de transferir desde el banco. Marca la operación como completada.', input: { label: 'Número de operación bancaria', required: true }, confirm: 'Registrar' }).then((reference) => { if (reference) settle.mutate({ kind, id: s.id, booking: s.booking_id, action: 'manual', reference }); })} />;
  return null;
}
const detail = (s: Settlement) => <>{s.external_ref ? <Text variant="caption" selectable>Referencia: {s.external_ref}</Text> : null}{s.last_error && s.status !== 'completed' ? <Text variant="caption" color="danger">{s.last_error}</Text> : null}</>;
export default function AdminPayments() {
  const [tab, setTab] = useState<'payments' | 'payouts' | 'refunds'>('payments');
  const { data, isPending, isError, refetch } = useAdminFinance();
  return <Screen wide back title="Pagos y liquidaciones" onRefresh={refetch}><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}><Chip label="Pagos" selected={tab === 'payments'} onPress={() => setTab('payments')} /><Chip label="Liberaciones" selected={tab === 'payouts'} onPress={() => setTab('payouts')} /><Chip label="Reembolsos" selected={tab === 'refunds'} onPress={() => setTab('refunds')} /></View>
    {isPending ? <SkeletonList /> : isError ? <ErrorState onRetry={() => void refetch()} /> : data[tab].length === 0 ? <EmptyState icon="cash-multiple" title="Sin movimientos" body="Aparecerán aquí a medida que ocurran." /> : <View style={{ gap: space.sm }}>
      {tab === 'payments' ? data.payments.map((p) => <Card key={p.id}><View style={{ flexDirection: 'row', gap: 6 }}><Badge {...paymentStatus[p.status]} />{p.provider === 'sandbox' ? <Badge label="Prueba" tone="warning" /> : null}</View><Line label={`${p.bookings.code} · ${p.bookings.client_name}`} value={money(p.amount)} strong /><Text variant="caption" selectable>{longDate(p.created_at)} · {p.provider} · {p.external_id ?? 'sin operación'}</Text>{p.payment_events.map((e) => <Text key={e.id} variant="caption">Evento {paymentStatus[e.reported_status].label.toLowerCase()}: {e.outcome}</Text>)}</Card>) : null}
      {tab === 'payouts' ? data.payouts.map((p) => <Card key={p.id}><Badge {...settlementStatus[p.status]} /><Line strong label={`${p.bookings.code} · ${p.bookings.professional_name}`} value={money(p.net)} /><Line label="Comisión" value={money(p.commission)} />{detail(p)}<Actions s={p} kind="payout" /></Card>) : null}
      {tab === 'refunds' ? data.refunds.map((r) => <Card key={r.id}><Badge {...settlementStatus[r.status]} /><Line strong label={`${r.bookings.code} · ${r.bookings.client_name}`} value={money(r.amount)} /><Text variant="caption">{r.reason}</Text>{detail(r)}<Actions s={r} kind="refund" /></Card>) : null}</View>}</Screen>;
}
