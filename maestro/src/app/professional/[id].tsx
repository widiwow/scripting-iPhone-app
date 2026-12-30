import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { useStartConversation } from '@/api/inbox';
import { useProfessional, useToggleFavorite } from '@/api/professionals';
import { useReportReview } from '@/api/work';
import { TrustBadges } from '@/components/cards';
import { ask, Avatar, Badge, Button, Card, EmptyState, ErrorState, Icon, IconButton, Notice, Rating, Row, Screen, Section, SkeletonList, Stars, Stat, Text } from '@/components/ui';
import { verificationLevels } from '@/lib/domain';
import { longDate, money, plural, relative, WEEKDAYS } from '@/lib/format';
import { publicUrl } from '@/lib/upload';
import { useUser } from '@/store/session';
import { radius, space } from '@/theme';

export default function ProfessionalScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const me = useUser();
  const { data, isPending, isError, refetch } = useProfessional(id);
  const favorite = useToggleFavorite();
  const report = useReportReview();
  const chat = useStartConversation((c) => router.push({ pathname: '/chat/[id]', params: { id: c } }));
  if (isPending) return <Screen back title="Perfil"><SkeletonList count={4} /></Screen>;
  if (isError) return <Screen back title="Perfil"><ErrorState onRetry={() => void refetch()} /></Screen>;
  const p = data.profile;
  if (!p) return <Screen back title="Perfil"><EmptyState icon="account-off-outline" title="Perfil no disponible" body="Este profesional no está recibiendo solicitudes." /></Screen>;
  const isClient = me.role === 'client';
  const { reviews } = data;
  const avg = (k: 'quality' | 'punctuality' | 'communication' | 'value') => reviews.reduce((n, r) => n + r[k], 0) / reviews.length;
  const quote = () => router.push({ pathname: '/request/new', params: { professional: p.user_id } });
  const groups = [...new Set(p.professional_services.map((s) => s.services.subcategories.categories.name))];
  return (
    <Screen back title="" onRefresh={refetch} right={isClient ? <IconButton name={data.favorite ? 'heart' : 'heart-outline'} color={data.favorite ? 'danger' : 'text'} label={data.favorite ? 'Quitar de favoritos' : 'Guardar en favoritos'} onPress={() => favorite.mutate({ id: p.user_id, on: !data.favorite })} /> : undefined}
      footer={isClient ? <><View style={{ flexDirection: 'row', gap: space.sm }}><Button variant="secondary" icon="message-outline" title="Mensaje" loading={chat.isPending} onPress={() => chat.mutate(p.user_id)} style={{ flex: 1 }} /><Button testID="ask-quote" title="Solicitar presupuesto" onPress={quote} style={{ flex: 1.6 }} /></View>
        <Text variant="caption" center>Para contratar, acepta el presupuesto que te envíe.</Text></> : undefined}>
      <View style={{ alignItems: 'center', gap: space.sm }}><Avatar name={p.display_name} uri={publicUrl('avatars', p.avatar_path)} size={104} /><Text variant="title" center>{p.display_name}</Text>{p.headline ? <Text color="textMuted" center>{p.headline}</Text> : null}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}><Rating value={p.rating_avg} count={p.rating_count} /><Text variant="caption">{p.communes?.name}</Text></View><TrustBadges identity={p.identity_verified} certified={p.certification_verified} demo={p.is_demo} level={p.verification_level} /></View>
      {p.is_demo ? <Notice tone="warning" icon="flask-outline">Esta persona no existe. El perfil, sus certificaciones y reseñas son datos de prueba.</Notice> : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}><Stat label="Trabajos completados" value={p.completed_jobs} /><Stat label="Experiencia declarada" value={plural(p.years_experience, 'año')} />{p.response_rate != null ? <Stat label="Responde solicitudes" value={`${p.response_rate} %`} /> : null}<Stat label="Nivel" value={`${p.verification_level} de 5`} /></View>
      <Text variant="caption" style={{ marginTop: -space.md }}>Nivel {p.verification_level}: {verificationLevels[p.verification_level]?.toLowerCase()}.</Text>
      {p.bio ? <Section title="Acerca de"><Text>{p.bio}</Text></Section> : null}
      <Section title="Servicios y tarifas referenciales">{groups.length === 0 ? <Text color="textMuted">Aún no publica servicios.</Text> : groups.map((g) => <Card key={g}><Text variant="label" color="secondary">{g}</Text>{p.professional_services.filter((s) => s.services.subcategories.categories.name === g).map((s) => <View key={s.services.id} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space.md, paddingVertical: 3 }}><Text style={{ flex: 1 }}>{s.services.name}</Text><Text variant="strong">desde {money(s.price_from)}</Text></View>)}</Card>)}<Text variant="caption">El valor final se define en el presupuesto.</Text></Section>
      <Section title="Certificaciones verificadas">{data.certifications.length === 0 ? <Text color="textMuted">No tiene certificaciones verificadas por MAESTRO.</Text> : data.certifications.map((c) => <Card key={c.title + c.identifier_hint}><View style={{ flexDirection: 'row', gap: space.md }}><Icon name="certificate-outline" color="info" /><View style={{ flex: 1, gap: 3 }}><Text variant="strong">{c.credential_name}{p.is_demo ? ' (demo)' : ''}</Text><Text variant="caption">{c.issuer} · N.º {c.identifier_hint}</Text><Text color="textMuted">{c.scope}</Text><Text variant="caption">Revisada el {longDate(c.reviewed_at)}{c.expires_on ? ` · vigente hasta el ${longDate(c.expires_on)}` : ''}</Text></View></View></Card>)}</Section>
      {p.portfolios.length > 0 ? <Section title="Galería de trabajos"><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.md }}>{p.portfolios.map((w) => <View key={w.id} style={{ width: 200, gap: 6 }}><Image source={{ uri: publicUrl('portfolio', w.image_path)! }} style={{ width: 200, height: 150, borderRadius: radius.md }} contentFit="cover" accessibilityLabel={w.title} /><Text variant="label">{w.title}</Text></View>)}</ScrollView></Section> : null}
      <Section title="Disponibilidad"><Card>{WEEKDAYS.map((d, i) => { const a = p.availability.find((x) => x.weekday === i + 1); return <View key={d} style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text color={a ? 'text' : 'placeholder'}>{d}</Text><Text color={a ? 'text' : 'placeholder'}>{a ? `${a.start_time.slice(0, 5)} a ${a.end_time.slice(0, 5)}` : 'No atiende'}</Text></View>; })}{p.accepts_urgent ? <Badge label="Acepta urgencias" tone="warning" icon="flash-outline" /> : null}</Card></Section>
      <Section title="Cobertura"><Text>Atiende hasta {p.coverage_radius_km} km desde {p.communes?.name}{p.service_areas.length ? `, además de ${p.service_areas.map((a) => a.communes.name).join(', ')}` : ''}.</Text></Section>
      <Section title={`Opiniones de clientes (${p.rating_count})`}>{reviews.length === 0 ? <Text color="textMuted">Todavía no tiene reseñas. Solo pueden opinar clientes con un trabajo finalizado.</Text> : <>
        <Card>{([['Calidad', 'quality'], ['Puntualidad', 'punctuality'], ['Comunicación', 'communication'], ['Precio/calidad', 'value']] as const).map(([l, k]) => <View key={k} style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text color="textMuted">{l}</Text><Stars label={l} value={avg(k)} /></View>)}</Card>
        {reviews.map((r) => <Card key={r.id}><View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}><Text variant="strong" style={{ flex: 1 }}>{r.client_name}</Text><Rating value={r.overall} /><IconButton name="flag-outline" color="placeholder" label="Denunciar reseña" onPress={() => void ask({ title: 'Denunciar reseña', input: { label: '¿Qué problema tiene?', required: true, multiline: true }, confirm: 'Denunciar' }).then((reason) => { if (reason) report.mutate({ id: r.id, reason }); })} /></View>{r.comment ? <Text>{r.comment}</Text> : null}<Text variant="caption">{relative(r.created_at)} · Contratación verificada{p.is_demo ? ' (demo)' : ''}</Text></Card>)}</>}</Section>
      {data.history.length > 0 ? <Section title="Historial de trabajos"><Card style={{ gap: 0 }}>{data.history.slice(0, 8).map((h, i) => <Row key={i} icon="check-circle-outline" title={h.service_name} subtitle={`${h.commune} · ${longDate(h.completed_at)}`} />)}</Card></Section> : null}
    </Screen>
  );
}
