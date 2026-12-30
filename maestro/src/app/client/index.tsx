import { router } from 'expo-router';
import { Pressable, ScrollView, View } from 'react-native';
import { useCatalog, useCommune } from '@/api/catalog';
import { queryClient } from '@/api/client';
import { useNotifications } from '@/api/inbox';
import { useTopProfessionals, type Filters } from '@/api/professionals';
import { useBookings, useRequests } from '@/api/work';
import { BookingCard, CategoryIcon, CompactProfessional } from '@/components/cards';
import { CommuneButton } from '@/components/CommuneButton';
import { Button, Card, Chip, EmptyState, Icon, IconButton, Screen, Section, Skeleton, Text } from '@/components/ui';
import { isClosed } from '@/lib/domain';
import { money, plural } from '@/lib/format';
import { useUser } from '@/store/session';
import { radius, softShadow, space, useTheme } from '@/theme';

const EXAMPLES = ['Necesito un gasfíter', 'Instalar una lámpara', 'Reparar una lavadora', 'Pintar una habitación'];
const toSearch = (params: Record<string, string | number>) => router.navigate({ pathname: '/client/search', params });

function Shelf({ title, filters }: { title: string; filters: Filters }) {
  const { data, isPending, isError } = useTopProfessionals(filters);
  if (isError || (data && data.length === 0)) return null;
  return <Section title={title} action="Ver todos" onAction={() => toSearch({ sort: filters.sort ?? 'relevance' })}>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -space.lg }} contentContainerStyle={{ gap: space.md, paddingHorizontal: space.lg, paddingBottom: 6 }}>
      {isPending ? [1, 2, 3].map((i) => <Skeleton key={i} width={176} height={168} style={{ borderRadius: radius.lg }} />) : data.map((p) => <CompactProfessional key={p.id} p={p} />)}</ScrollView></Section>;
}

export default function ClientHome() {
  const user = useUser();
  const { colors } = useTheme();
  const commune = useCommune();
  const catalog = useCatalog();
  const bookings = useBookings();
  const requests = useRequests();
  const unread = useNotifications().data?.filter((n) => !n.read_at).length ?? 0;
  const categories = catalog.data?.filter((c) => c.is_active) ?? [];
  const popular = categories.flatMap((c) => c.services.filter((s) => s.is_popular)).slice(0, 8);
  const active = bookings.data?.filter((b) => !isClosed(b.status)) ?? [];
  const pending = requests.data?.filter((r) => r.status === 'sent' || r.status === 'quoted') ?? [];
  const quoted = pending.filter((r) => r.status === 'quoted').length;
  const near = { commune: commune?.id ?? null };
  return (
    <Screen onRefresh={() => queryClient.invalidateQueries()}>
      <View style={{ gap: space.lg }}>
        <View style={{ flexDirection: 'row' }}><View style={{ flex: 1 }}><CommuneButton /><Text variant="display">Hola, {user.first_name}</Text></View><IconButton name="bell-outline" label="Notificaciones" badge={unread} onPress={() => router.push('/notifications')} /></View>
        <Pressable testID="home-search" accessibilityRole="search" accessibilityLabel="¿Qué necesitas reparar?" onPress={() => toSearch({ focus: '1' })} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 58, paddingHorizontal: space.lg, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, opacity: pressed ? 0.85 : 1, ...softShadow(colors) })}>
          <Icon name="magnify" color="secondary" /><Text color="placeholder" style={{ fontSize: 16 }}>¿Qué necesitas reparar?</Text></Pressable>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -space.lg }} contentContainerStyle={{ gap: space.sm, paddingHorizontal: space.lg }}>{EXAMPLES.map((e) => <Chip key={e} label={e} onPress={() => toSearch({ q: e })} />)}</ScrollView>
      </View>
      {pending.length > 0 ? <Card label="Mis solicitudes" onPress={() => router.navigate({ pathname: '/client/bookings', params: { tab: 'requests' } })} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <Icon name="file-document-edit-outline" color="secondary" size={26} /><View style={{ flex: 1 }}><Text variant="strong">{plural(pending.length, 'solicitud en curso', 'solicitudes en curso')}</Text><Text variant="caption">{quoted ? `${plural(quoted, 'con presupuesto', 'con presupuestos')} para revisar` : 'Esperando presupuestos'}</Text></View><Icon name="chevron-right" color="placeholder" /></Card> : null}
      {active.length > 0 ? <Section title="Contrataciones activas" action="Ver todas" onAction={() => router.navigate('/client/bookings')}>{active.slice(0, 2).map((b) => <BookingCard key={b.id} b={b} as="client" />)}</Section> : null}
      <Section title="Categorías">
        {catalog.isPending ? <Skeleton height={220} style={{ borderRadius: radius.lg }} /> : catalog.isError ? <EmptyState icon="cloud-off-outline" title="No pudimos cargar las categorías" body="Revisa tu conexión." action="Reintentar" onAction={() => void catalog.refetch()} />
          : <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>{categories.map((c) => <Card key={c.id} label={c.name} onPress={() => toSearch({ category: c.id })} style={{ flexGrow: 1, flexBasis: '30%', minWidth: 100, alignItems: 'center', paddingVertical: space.md, paddingHorizontal: 4, gap: 6 }}>
            <View style={{ width: 48, height: 48, borderRadius: 16, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' }}><CategoryIcon name={c.icon} /></View><Text variant="label" center numberOfLines={2} style={{ minHeight: 34, fontSize: 11.5, lineHeight: 16 }}>{c.name}</Text></Card>)}</View>}
      </Section>
      <Shelf title="Recomendados para ti" filters={{ ...near, sort: 'relevance' }} />
      {commune ? <Shelf title={`Cerca de ${commune.name}`} filters={{ ...near, sort: 'distance' }} /> : null}
      <Shelf title="Mejor evaluados" filters={{ sort: 'rating' }} />
      {popular.length > 0 ? <Section title="Servicios populares"><Card style={{ paddingVertical: space.xs, gap: 0 }}>{popular.map((s, i) => <Pressable key={s.id} accessibilityRole="button" accessibilityLabel={s.name} onPress={() => toSearch({ category: s.category_id, service: s.id })}
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', minHeight: 56, gap: space.md, borderTopWidth: i ? 1 : 0, borderTopColor: colors.border, opacity: pressed ? 0.6 : 1 })}><View style={{ flex: 1 }}><Text variant="strong">{s.name}</Text><Text variant="caption">Referencia: {money(s.ref_price_min)} a {money(s.ref_price_max)}</Text></View><Icon name="chevron-right" color="placeholder" /></Pressable>)}</Card></Section> : null}
      <Button icon="map-outline" variant="secondary" title="Ver profesionales en el mapa" onPress={() => router.push('/map')} />
    </Screen>
  );
}
