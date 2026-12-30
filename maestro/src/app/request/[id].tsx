import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useAcceptQuotation, useAnswerQuotation, useRequest, useRequestAction, useWithdrawQuotation, type QuotationRow } from '@/api/work';
import { PhotoStrip, PriceBreakdown, TrustBadges } from '@/components/cards';
import { ask, Avatar, Badge, Button, Card, EmptyState, ErrorState, Line, Notice, Rating, Screen, Section, SkeletonList, Text } from '@/components/ui';
import { quotationStatus, requestStatus, urgency } from '@/lib/domain';
import { longDate, money, plural, relative, shortDate, toDay } from '@/lib/format';
import { publicUrl } from '@/lib/upload';
import { useUser } from '@/store/session';
import { space } from '@/theme';

export default function RequestDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const me = useUser();
  const { data: r, isPending, isError, refetch } = useRequest(id);
  const action = useRequestAction(id);
  const withdraw = useWithdrawQuotation();
  const [compare, setCompare] = useState(false);
  const mine = r?.request_recipients.find((x) => x.professional_id === me.id);
  const { mutate } = action;
  useEffect(() => { if (mine?.status === 'sent') mutate('view'); }, [mine?.status, mutate]);
  if (isPending) return <Screen back title="Solicitud"><SkeletonList /></Screen>;
  if (isError) return <Screen back title="Solicitud"><ErrorState onRetry={() => void refetch()} /></Screen>;
  if (!r) return <Screen back title="Solicitud"><EmptyState icon="file-remove-outline" title="Solicitud no disponible" body="No existe o no tienes acceso." /></Screen>;
  const isClient = r.client_id === me.id;
  const isPro = !!mine;
  const open = r.status === 'sent' || r.status === 'quoted';
  const visible = r.quotations.filter((q) => (isClient ? !['superseded', 'withdrawn'].includes(q.status) : true));
  const live = visible.filter((q) => q.status === 'sent');
  const own = isPro ? r.quotations.find((q) => ['sent', 'changes_requested', 'accepted'].includes(q.status)) : undefined;
  const s = requestStatus[r.status];
  const booking = r.bookings;
  const cancel = async () => { if ((await ask({ title: 'Cancelar solicitud', body: 'Los presupuestos recibidos dejarán de estar disponibles.', confirm: 'Cancelar solicitud', danger: true })) !== null) action.mutate('cancel'); };
  return (
    <Screen back title={r.code} onRefresh={refetch}
      footer={isPro && open ? <View style={{ flexDirection: 'row', gap: space.sm }}>
        {!own && mine?.status !== 'declined' ? <Button variant="secondary" title="No puedo" loading={action.isPending} onPress={() => action.mutate('decline')} style={{ flex: 1 }} /> : null}
        {own ? <Button variant="secondary" title="Retirar" loading={withdraw.isPending} onPress={() => withdraw.mutate(own.id)} style={{ flex: 1 }} /> : null}
        <Button testID="write-quote" title={own ? 'Modificar presupuesto' : 'Enviar presupuesto'} onPress={() => router.push({ pathname: '/quote/[request]', params: { request: r.id } })} style={{ flex: 1.8 }} /></View>
        : booking && (isClient || own) ? <Button title="Ver contratación" onPress={() => router.push({ pathname: '/booking/[id]', params: { id: booking.id } })} /> : undefined}>
      <Card><View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Badge label={s.label} tone={s.tone} /><Text variant="caption">{relative(r.created_at)}</Text></View><Text variant="title">{r.services.name}</Text><Text>{r.description}</Text>
        {isPro ? <Line label="Cliente" value={r.client_name} /> : null}<Line label="Comuna" value={r.communes.name} />{r.request_addresses ? <Line label="Dirección" value={r.request_addresses.address_line} /> : null}<Line label="Fecha deseada" value={r.desired_date ? longDate(r.desired_date) : 'Flexible'} /><Line label="Urgencia" value={urgency[r.urgency]} />
        <PhotoStrip bucket="requests" paths={r.request_photos.map((p) => p.path)} /></Card>
      {isPro && !r.request_addresses ? <Notice icon="lock-outline">Verás la dirección exacta cuando el cliente acepte tu presupuesto y se confirme el pago.</Notice> : null}
      {isPro && own?.status === 'changes_requested' ? <Notice tone="warning" icon="pencil-outline">El cliente pide cambios: {own.client_note}</Notice> : null}
      <Section title={isClient ? `Presupuestos (${visible.length})` : 'Tus presupuestos'} action={live.length > 1 ? (compare ? 'Ver detalle' : 'Comparar') : undefined} onAction={() => setCompare(!compare)}>
        {visible.length === 0 ? <EmptyState icon="file-clock-outline" title={isClient ? 'Esperando presupuestos' : 'Aún no envías un presupuesto'} body={isClient ? `${plural(r.request_recipients.length, 'profesional recibió', 'profesionales recibieron')} tu solicitud. Te avisaremos cuando respondan.` : `Referencia para este servicio: ${money(r.services.ref_price_min)} a ${money(r.services.ref_price_max)}.`} />
          : compare && live.length > 1 ? <Comparison rows={live} /> : visible.map((q) => <Quote key={q.id} q={q} isClient={isClient} open={open} />)}</Section>
      {isClient && open ? <Button variant="danger" title="Cancelar solicitud" loading={action.isPending} onPress={() => void cancel()} /> : null}
    </Screen>
  );
}

function Quote({ q, isClient, open }: { q: QuotationRow; isClient: boolean; open: boolean }) {
  const accept = useAcceptQuotation((id) => router.replace({ pathname: '/booking/[id]', params: { id } }));
  const answer = useAnswerQuotation();
  const p = q.professional_profiles;
  const s = quotationStatus[q.status];
  const expired = q.valid_until < toDay(new Date());
  const act = async (kind: 'accept' | 'reject' | 'changes') => {
    if (kind === 'accept') { if ((await ask({ title: 'Aceptar presupuesto', body: `Contratarás a ${p?.display_name} por ${money(q.total)}. El siguiente paso es el pago.`, confirm: 'Aceptar' })) !== null) accept.mutate(q.id); return; }
    const note = await ask(kind === 'reject' ? { title: 'Rechazar presupuesto', input: { label: 'Motivo (opcional)' }, confirm: 'Rechazar', danger: true } : { title: 'Solicitar modificaciones', input: { label: '¿Qué te gustaría cambiar?', required: true, multiline: true }, confirm: 'Enviar' });
    if (note !== null) answer.mutate({ id: q.id, note, changes: kind === 'changes' });
  };
  return (
    <Card testID="quote-card" style={{ gap: space.md }}>
      {isClient && p ? <View style={{ gap: space.sm }}><View style={{ flexDirection: 'row', gap: space.md, alignItems: 'center' }}><Avatar name={p.display_name} uri={publicUrl('avatars', p.avatar_path)} /><View style={{ flex: 1 }}><Text variant="strong">{p.display_name}</Text><Rating value={p.rating_avg} count={p.rating_count} /></View><Button small variant="ghost" title="Ver perfil" onPress={() => router.push({ pathname: '/professional/[id]', params: { id: q.professional_id } })} /></View><TrustBadges identity={p.identity_verified} certified={p.certification_verified} demo={p.is_demo} /></View> : null}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Badge label={s.label} tone={s.tone} /><Text variant="caption">Versión {q.version}</Text></View>
      <Text>{q.description}</Text><PriceBreakdown q={q} />
      <View style={{ gap: 4 }}><Line label="Fecha estimada" value={longDate(q.estimated_date)} /><Line label="Duración" value={`${String(q.estimated_hours).replace('.', ',')} h`} /><Line label="Válido hasta" value={longDate(q.valid_until)} /></View>{q.conditions ? <Text variant="caption">Condiciones: {q.conditions}</Text> : null}{q.client_note ? <Text variant="caption">Comentario del cliente: {q.client_note}</Text> : null}
      {isClient && open && q.status === 'sent' ? expired ? <Notice tone="warning">Este presupuesto venció. Pide al profesional que lo actualice.</Notice> : <View style={{ gap: space.sm }}><Button testID="accept-quote" title={`Aceptar por ${money(q.total)}`} loading={accept.isPending} onPress={() => void act('accept')} />
        <View style={{ flexDirection: 'row', gap: space.sm }}><Button small variant="secondary" title="Pedir cambios" onPress={() => void act('changes')} style={{ flex: 1 }} /><Button small variant="danger" title="Rechazar" onPress={() => void act('reject')} style={{ flex: 1 }} /></View></View> : null}
    </Card>
  );
}
function Comparison({ rows }: { rows: QuotationRow[] }) {
  const accept = useAcceptQuotation((id) => router.replace({ pathname: '/booking/[id]', params: { id } }));
  const best = Math.min(...rows.map((q) => q.total));
  const fields: [string, (q: QuotationRow) => string][] = [['Mano de obra', (q) => money(q.labor)], ['Materiales', (q) => money(q.materials)], ['Adicionales', (q) => money(q.extras)], ['Fecha', (q) => shortDate(q.estimated_date)], ['Duración', (q) => `${String(q.estimated_hours).replace('.', ',')} h`],
    ['Calificación', (q) => (q.professional_profiles?.rating_count ? String(q.professional_profiles.rating_avg).replace('.', ',') : 'Sin reseñas')], ['Trabajos', (q) => String(q.professional_profiles?.completed_jobs ?? 0)], ['Identidad', (q) => (q.professional_profiles?.identity_verified ? 'Verificada' : 'Sin verificar')], ['Vigencia', (q) => shortDate(q.valid_until)]];
  const confirm = async (q: QuotationRow) => { if ((await ask({ title: 'Aceptar presupuesto', body: `Contratarás a ${q.professional_profiles?.display_name} por ${money(q.total)}.`, confirm: 'Aceptar' })) !== null) accept.mutate(q.id); };
  return <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.md }}>{rows.map((q) => <Card key={q.id} style={{ width: 214, gap: space.sm }}><Text variant="strong" numberOfLines={1}>{q.professional_profiles?.display_name}</Text><Text variant="title">{money(q.total)}</Text>{q.total === best ? <Badge label="Menor precio" tone="success" /> : <View style={{ height: 23 }} />}
    {fields.map(([l, f]) => <View key={l}><Text variant="caption">{l}</Text><Text variant="label">{f(q)}</Text></View>)}{q.professional_profiles?.is_demo ? <Badge label="Demo" tone="warning" /> : null}<Button small title="Aceptar" loading={accept.isPending} onPress={() => void confirm(q)} /></Card>)}</ScrollView>;
}
