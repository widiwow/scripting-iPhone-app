import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { settle, useAdvance, useBooking, type Terms } from '@/api/work';
import { PhotoStrip, PriceBreakdown, SandboxNotice } from '@/components/cards';
import { ask, Badge, Button, Card, DateField, EmptyState, ErrorState, Icon, Line, Notice, Row, Screen, Section, Sheet, SkeletonList, Text } from '@/components/ui';
import { actionLabel, bookingActions, bookingStatus, bookingStep, bookingSteps, disputeReasons, isClosed, settlementStatus, type BookingAction } from '@/lib/domain';
import { longDate, money, shortDate, time, toDay } from '@/lib/format';
import { useUser } from '@/store/session';
import { space, useTheme } from '@/theme';

const hints: Record<string, [string, string]> = {
  payment_pending: ['Paga para reservar la visita.', 'Esperando el pago del cliente.'], payment_confirmed: ['El profesional confirmará la fecha de la visita.', 'Confirma la fecha de la visita.'],
  scheduled: ['La visita está agendada.', 'Avísale al cliente cuando vayas en camino.'], en_route: ['El profesional va a tu domicilio.', 'Marca el inicio cuando comiences.'], in_progress: ['El trabajo está en curso.', 'Cuando termines, márcalo para que el cliente lo revise.'],
  pending_approval: ['Revisa el trabajo. Confirma si está conforme o reporta un problema.', 'El cliente está revisando el trabajo.'], release_pending: ['Confirmaste el trabajo. Se está procesando el pago al profesional.', 'El cliente aprobó. Tu pago está en proceso.'],
  released: ['Trabajo finalizado.', 'Trabajo finalizado y pago liberado.'], disputed: ['Administración revisará los antecedentes. El pago está detenido.', 'Administración revisará los antecedentes. El pago está detenido.'],
  refund_pending: ['Tu reembolso está en proceso.', 'El pago se devolverá al cliente.'], refunded: ['Te devolvimos el pago.', 'El pago se devolvió al cliente.'], cancelled: ['Esta contratación fue cancelada.', 'Esta contratación fue cancelada.'],
};
export default function BookingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const me = useUser();
  const { colors } = useTheme();
  const { data: b, isPending, isError, refetch } = useBooking(id);
  const advance = useAdvance(id);
  const [scheduling, setScheduling] = useState(false);
  const [date, setDate] = useState<string | null>(null);
  const stuck = b?.status === 'release_pending' || b?.status === 'refund_pending';
  useEffect(() => { if (stuck) void settle(id).then(() => refetch()); }, [stuck, id, refetch]);
  if (isPending) return <Screen back title="Contratación"><SkeletonList /></Screen>;
  if (isError) return <Screen back title="Contratación"><ErrorState onRetry={() => void refetch()} /></Screen>;
  if (!b) return <Screen back title="Contratación"><EmptyState icon="file-remove-outline" title="Contratación no disponible" body="No existe o no tienes acceso." /></Screen>;
  const role = b.client_id === me.id ? 'client' : b.professional_id === me.id ? 'professional' : null;
  const isPro = role === 'professional';
  const s = bookingStatus[b.status];
  const terms = b.terms as unknown as Terms;
  const step = bookingStep(b.status);
  const actions = role ? bookingActions(b.status, role).filter((a) => a !== 'review' || !b.reviews) : [];
  const primary = actions.filter((a) => a !== 'cancel' && a !== 'dispute');
  const secondary = actions.filter((a) => a === 'cancel' || a === 'dispute');
  const paid = b.payments.find((p) => ['approved', 'refunded', 'partially_refunded'].includes(p.status));
  const sandbox = b.payments.some((p) => p.provider === 'sandbox');
  const site = b.service_requests;
  const run = async (a: BookingAction) => {
    if (a === 'pay') return router.push({ pathname: '/pay/[booking]', params: { booking: id } });
    if (a === 'dispute') return router.push({ pathname: '/dispute/[booking]', params: { booking: id } });
    if (a === 'review') return router.push({ pathname: '/review/[booking]', params: { booking: id } });
    if (a === 'schedule') { setDate(b.scheduled_date < toDay(new Date()) ? null : b.scheduled_date); return setScheduling(true); }
    if (a === 'cancel') { const note = await ask({ title: 'Cancelar contratación', body: paid ? 'Se solicitará el reembolso total al cliente.' : undefined, input: { label: 'Motivo', required: true }, confirm: 'Cancelar', danger: true }); if (note) advance.mutate({ action: a, note }); return; }
    const body = a === 'approve' ? 'Al confirmar, se solicitará el pago al profesional. Esta acción no se puede deshacer.' : a === 'finish' ? 'El cliente recibirá un aviso para revisar el trabajo.' : undefined;
    if (a === 'approve' || a === 'finish') { if ((await ask({ title: actionLabel[a], body, confirm: 'Confirmar' })) === null) return; }
    advance.mutate({ action: a });
  };
  return (
    <Screen back title={b.code} onRefresh={refetch} footer={primary.length ? primary.map((a) => <Button key={a} testID={`action-${a}`} title={a === 'pay' ? `Pagar ${money(b.total)}` : actionLabel[a]} loading={advance.isPending} onPress={() => void run(a)} />) : undefined}>
      <Card style={{ gap: space.md }}><Badge label={s.label} tone={s.tone} /><Text variant="title">{b.service_name}</Text>{role ? <Text color="textMuted">{hints[b.status]?.[isPro ? 1 : 0]}</Text> : null}
        {step >= 0 ? <View style={{ flexDirection: 'row' }} accessibilityLabel={`Paso ${Math.min(step + 1, bookingSteps.length)} de ${bookingSteps.length}`}>{bookingSteps.map((l, i) => <View key={l} style={{ flex: 1, gap: 6 }}><View style={{ height: 5, borderRadius: 3, marginRight: 4, backgroundColor: i < step ? colors.secondary : i === step ? colors.accent : colors.border }} /><Text variant="caption" style={{ fontSize: 11 }} color={i <= step ? 'text' : 'placeholder'}>{l}</Text></View>)}</View> : null}</Card>
      {sandbox ? <SandboxNotice /> : null}
      <Card style={{ gap: space.xs }}>
        {role === 'client' ? <Row icon="account-hard-hat-outline" title={b.professional_name} subtitle="Ver perfil" onPress={() => router.push({ pathname: '/professional/[id]', params: { id: b.professional_id } })} /> : <Row icon="account-outline" title={b.client_name} subtitle="Cliente" />}
        <Row icon="calendar-blank-outline" title={longDate(b.scheduled_date)} subtitle={['payment_pending', 'payment_confirmed'].includes(b.status) ? 'Fecha estimada, por confirmar' : 'Fecha de la visita'} />
        <Row icon="map-marker-outline" title={site.request_addresses?.address_line ?? site.communes.name} subtitle={site.request_addresses ? site.communes.name : isPro ? (isClosed(b.status) ? 'La dirección ya no está disponible: el trabajo está cerrado' : 'La dirección se muestra con el pago confirmado') : null} />
        {role && b.conversations ? <Row testID="open-chat" icon="message-outline" title="Conversación" subtitle="Coordina los detalles por aquí" onPress={() => router.push({ pathname: '/chat/[id]', params: { id: b.conversations!.id } })} /> : null}
        {paid && role === 'client' ? <Row icon="receipt-text-outline" title="Comprobante" subtitle={`${money(paid.amount)} · ${longDate(paid.approved_at ?? paid.created_at)}`} onPress={() => router.push({ pathname: '/receipt/[id]', params: { id: paid.id } })} /> : null}</Card>
      {b.disputes ? <Section title="Disputa"><Card><Badge label={b.disputes.status === 'open' ? 'En revisión' : 'Resuelta'} tone={b.disputes.status === 'open' ? 'danger' : 'success'} /><Text variant="strong">{disputeReasons[b.disputes.reason]}</Text><Text>{b.disputes.description}</Text><PhotoStrip bucket="disputes" paths={b.disputes.dispute_photos.map((p) => p.path)} />{b.disputes.resolution_note ? <Notice tone="success" icon="gavel">{b.disputes.resolution_note}{b.disputes.refund_amount ? ` Reembolso: ${money(b.disputes.refund_amount)}.` : ''}</Notice> : null}</Card></Section> : null}
      <Section title="Orden de trabajo"><Card style={{ gap: space.md }}><View><Text variant="caption">Lo que pidió el cliente</Text><Text>{site.description}</Text></View><PhotoStrip bucket="requests" paths={site.request_photos.map((p) => p.path)} /><View><Text variant="caption">Trabajo acordado</Text><Text>{terms.description}</Text></View><PriceBreakdown q={terms} />{terms.conditions ? <Text variant="caption">Condiciones: {terms.conditions}</Text> : null}</Card></Section>
      {isPro || me.role === 'admin' ? <Section title={isPro ? 'Tu ingreso' : 'Liquidación'}><Card><Line label="Total del trabajo" value={money(b.total)} /><Line label={`Comisión MAESTRO (${(b.commission_rate * 100).toFixed(1).replace('.0', '').replace('.', ',')} %${b.commission_fixed ? ` + ${money(b.commission_fixed)}` : ''})`} value={`−${money(b.payouts?.commission ?? b.commission)}`} />
        {b.payouts && b.payouts.gross < b.total ? <Line label="Reembolsado al cliente" value={`−${money(b.total - b.payouts.gross)}`} /> : null}<Line strong label={isPro ? 'Recibes' : 'Recibe el profesional'} value={money(b.payouts?.net ?? b.professional_net)} />{b.payouts ? <Badge {...settlementStatus[b.payouts.status]} /> : null}</Card></Section> : null}
      {b.refunds.map((r) => <Card key={r.id}><Line label="Reembolso" value={money(r.amount)} /><Badge {...settlementStatus[r.status]} /></Card>)}
      <Section title="Historial"><Card>{[...b.booking_events].reverse().map((e, i) => <View key={e.id} style={{ flexDirection: 'row', gap: space.md }}><Icon name={i ? 'circle-small' : 'circle-medium'} color={i ? 'placeholder' : 'secondary'} /><View style={{ flex: 1 }}><Text variant={i ? 'body' : 'strong'}>{bookingStatus[e.to_status].label}</Text><Text variant="caption">{shortDate(e.created_at)}, {time(e.created_at)}{e.note ? ` · ${e.note}` : ''}</Text></View></View>)}</Card></Section>
      {secondary.map((a) => <Button key={a} testID={`action-${a}`} variant={a === 'cancel' ? 'danger' : 'secondary'} icon={a === 'dispute' ? 'alert-circle-outline' : undefined} title={actionLabel[a]} onPress={() => void run(a)} />)}
      <Sheet visible={scheduling} onClose={() => setScheduling(false)} title="Confirmar visita"><View style={{ padding: space.lg, gap: space.lg }}><DateField label="Fecha de la visita" value={date} onChange={setDate} hint="Coordina la hora por el chat" /><Button testID="confirm-schedule" title="Confirmar fecha" disabled={!date} loading={advance.isPending} onPress={() => { setScheduling(false); advance.mutate({ action: 'schedule', date: date! }); }} /></View></Sheet>
    </Screen>
  );
}
