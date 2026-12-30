import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { useAdminDisputes, useResolveDispute } from '@/api/admin';
import { PhotoStrip } from '@/components/cards';
import { Badge, Button, Card, Chip, EmptyState, ErrorState, Input, Line, MoneyInput, Screen, Sheet, SkeletonList, Text } from '@/components/ui';
import { disputeReasons } from '@/lib/domain';
import { longDate, money } from '@/lib/format';
import type { Enums } from '@/types/database';
import { space } from '@/theme';

const outcomes: Record<Enums<'dispute_resolution'>, string> = { full_refund: 'Reembolso total', partial_refund: 'Reembolso parcial', release: 'Pagar al profesional' };
export default function Disputes() {
  const { data, isPending, isError, refetch } = useAdminDisputes();
  const resolve = useResolveDispute();
  const [target, setTarget] = useState<NonNullable<typeof data>[number] | null>(null);
  const [resolution, setResolution] = useState<Enums<'dispute_resolution'>>('full_refund');
  const [refund, setRefund] = useState(0);
  const [note, setNote] = useState('');
  const badRefund = resolution === 'partial_refund' && !!target && (refund <= 0 || refund >= target.bookings.total);
  const close = () => { setTarget(null); setNote(''); setRefund(0); setResolution('full_refund'); };
  return <Screen wide back title="Disputas" onRefresh={refetch}>{isPending ? <SkeletonList /> : isError ? <ErrorState onRetry={() => void refetch()} /> : data.length === 0 ? <EmptyState icon="scale-balance" title="Sin disputas" body="Ojalá siga así." /> : <View style={{ gap: space.md }}>{[...data].sort((a, b) => a.status.localeCompare(b.status)).map((d) => <Card key={d.id}><View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Badge label={d.status === 'open' ? 'Abierta' : 'Resuelta'} tone={d.status === 'open' ? 'danger' : 'success'} /><Text variant="caption">{longDate(d.created_at)}</Text></View>
    <Text variant="strong">{d.bookings.code} · {d.bookings.service_name}</Text><Line label="Cliente" value={d.bookings.client_name} /><Line label="Profesional" value={d.bookings.professional_name} /><Line label="Abierta por" value={d.opened_by === d.bookings.client_id ? 'Cliente' : 'Profesional'} /><Line label="Monto" value={money(d.bookings.total)} /><Text variant="label">{disputeReasons[d.reason]}</Text><Text>{d.description}</Text><PhotoStrip bucket="disputes" paths={d.dispute_photos.map((p) => p.path)} />
    {d.resolution ? <Text variant="caption">{outcomes[d.resolution]}{d.refund_amount ? ` (${money(d.refund_amount)})` : ''}: {d.resolution_note}</Text> : null}<View style={{ flexDirection: 'row', gap: space.sm }}><Button small variant="secondary" title="Ver contratación" onPress={() => router.push({ pathname: '/booking/[id]', params: { id: d.bookings.id } })} style={{ flex: 1 }} />{d.status === 'open' ? <Button testID="resolve" small title="Resolver" onPress={() => setTarget(d)} style={{ flex: 1 }} /> : null}</View></Card>)}</View>}
    <Sheet visible={!!target} onClose={close} title="Resolver disputa">{target ? <View style={{ padding: space.lg, gap: space.lg }}><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>{(Object.keys(outcomes) as Enums<'dispute_resolution'>[]).map((o) => <Chip key={o} label={outcomes[o]} selected={resolution === o} onPress={() => setResolution(o)} />)}</View>
      {resolution === 'partial_refund' ? <MoneyInput label={`Monto a reembolsar (total ${money(target.bookings.total)})`} value={refund} onChange={setRefund} error={refund && badRefund ? 'Debe ser menor que el total' : undefined} /> : null}<Input label="Fundamento (lo verán ambas partes)" multiline value={note} onChangeText={setNote} hint={note.trim().length < 10 ? 'Mínimo 10 caracteres' : undefined} />
      <Button testID="confirm-resolve" title="Resolver" disabled={note.trim().length < 10 || badRefund} loading={resolve.isPending} onPress={() => resolve.mutate({ id: target.id, booking: target.bookings.id, resolution, note, refund: resolution === 'partial_refund' ? refund : undefined }, { onSuccess: close })} /></View> : null}</Sheet></Screen>;
}
