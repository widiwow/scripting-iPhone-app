import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, FlatList, ScrollView, TextInput, View } from 'react-native';
import { useCatalog, useCommune, useTerritory } from '@/api/catalog';
import { useSearch, type Filters } from '@/api/professionals';
import { ProfessionalCard } from '@/components/cards';
import { CommuneButton } from '@/components/CommuneButton';
import { Button, Chip, EmptyState, ErrorState, Icon, IconButton, MoneyInput, Row, Screen, Select, Sheet, SkeletonList, Text, Toggle } from '@/components/ui';
import { plural, WEEKDAYS } from '@/lib/format';
import { font, radius, space, useTheme } from '@/theme';

const SORTS = [{ value: 'relevance', label: 'Recomendados' }, { value: 'distance', label: 'Más cercanos' }, { value: 'rating', label: 'Mejor evaluados' }, { value: 'price', label: 'Más económicos' }, { value: 'experience', label: 'Mayor experiencia' }, { value: 'jobs', label: 'Más trabajos completados' }];
const EXAMPLES = ['Necesito un gasfíter', 'Instalar una lámpara', 'Reparar una lavadora', 'Pintar una habitación', 'Destapar cañería', 'Cambiar cerradura'];
const num = (v: string | undefined) => (v ? Number(v) : null);

export default function Search() {
  const { colors } = useTheme();
  const params = useLocalSearchParams<{ q?: string; category?: string; service?: string; sort?: string; focus?: string }>();
  const commune = useCommune();
  const { data: catalog } = useCatalog();
  const { data: territory } = useTerritory();
  const [text, setText] = useState(params.q ?? '');
  const [focused, setFocused] = useState(false);
  const [open, setOpen] = useState(false);
  const [filters, setFilters] = useState<Filters>({ query: params.q, category: num(params.category), service: num(params.service), sort: params.sort ?? 'relevance' });
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const set = (patch: Partial<Filters>) => setFilters((f) => ({ ...f, ...patch }));

  // La pestaña permanece montada: cada navegación con parámetros nuevos inicia otra búsqueda.
  const key = JSON.stringify(params);
  const [seen, setSeen] = useState(key);
  if (key !== seen) {
    setSeen(key);
    if (params.q || params.category || params.sort) { setText(params.q ?? ''); setFilters({ query: params.q, category: num(params.category), service: num(params.service), sort: params.sort ?? 'relevance' }); }
  }
  useEffect(() => { if (params.focus) { const t = setTimeout(() => input.current?.focus(), 250); return () => clearTimeout(t); } }, [params.focus, key]);
  useEffect(() => { const t = setTimeout(() => setFilters((f) => (f.query === text ? f : { ...f, query: text })), 350); return () => clearTimeout(t); }, [text]);

  const effective = useMemo<Filters>(() => ({ ...filters, commune: filters.region ? null : commune?.id }), [filters, commune?.id]);
  const q = useSearch(effective);
  const rows = q.data?.pages.flat() ?? [];
  const total = rows[0]?.total_count ?? 0;
  const category = catalog?.find((c) => c.id === filters.category);
  const count = [filters.service, filters.region, filters.maxKm, filters.priceMin, filters.priceMax, filters.minRating, filters.weekday, filters.minJobs].filter((v) => v != null && v !== 0).length + (filters.identity ? 1 : 0) + (filters.certified ? 1 : 0);
  const clean = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const suggestions = text.trim().length > 1 ? (catalog ?? []).flatMap((c) => c.services).filter((s) => clean(`${s.name} ${s.keywords}`).includes(clean(text.trim()))).slice(0, 5) : [];
  const clear = () => setFilters({ query: filters.query, category: filters.category, sort: filters.sort });
  return (
    <Screen scroll={false}>
      <View style={{ padding: space.lg, paddingBottom: space.sm, gap: space.md }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><CommuneButton /><Button small variant="ghost" icon="map-outline" title="Mapa" onPress={() => router.push({ pathname: '/map', params: filters.category ? { category: filters.category } : {} })} /></View>
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', minHeight: 50, borderRadius: radius.md, borderWidth: 1, borderColor: focused ? colors.secondary : colors.border, backgroundColor: colors.surface, paddingLeft: space.md }}>
            <Icon name="magnify" color="textMuted" /><TextInput ref={input} testID="search-input" accessibilityLabel="¿Qué necesitas reparar?" placeholder="¿Qué necesitas reparar?" placeholderTextColor={colors.placeholder} value={text} onChangeText={setText} onFocus={() => setFocused(true)} onBlur={() => setTimeout(() => setFocused(false), 150)} returnKeyType="search" maxLength={120}
              style={{ flex: 1, minHeight: 48, paddingHorizontal: space.sm, fontFamily: font.regular, fontSize: 16, color: colors.text, outlineStyle: 'none' } as object} />
            {text ? <IconButton name="close" label="Borrar búsqueda" color="textMuted" onPress={() => setText('')} /> : null}</View>
          <Button testID="open-filters" variant={count ? 'primary' : 'secondary'} icon="tune-variant" title={count ? String(count) : 'Filtros'} onPress={() => setOpen(true)} />
        </View>
        {focused && suggestions.length > 0 ? <View style={{ backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, paddingHorizontal: space.md }}>{suggestions.map((s) => <Row key={s.id} icon="magnify" title={s.name} onPress={() => { setText(''); setFilters({ category: s.category_id, service: s.id, sort: filters.sort }); input.current?.blur(); }} />)}</View> : null}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={{ marginHorizontal: -space.lg }} contentContainerStyle={{ gap: space.sm, paddingHorizontal: space.lg }}>
          {!text && !filters.category ? EXAMPLES.map((e) => <Chip key={e} label={e} onPress={() => setText(e)} />)
            : <><Chip label="Todas" selected={!filters.category} onPress={() => set({ category: null, service: null })} />{catalog?.filter((c) => c.is_active).map((c) => <Chip key={c.id} label={c.name} selected={c.id === filters.category} onPress={() => set({ category: c.id, service: null })} />)}</>}
        </ScrollView>
      </View>
      {q.isPending ? <View style={{ padding: space.lg }}><SkeletonList /></View> : q.isError ? <ErrorState onRetry={() => void q.refetch()} /> :
        <FlatList data={rows} keyExtractor={(p) => p.id} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: space.lg, paddingTop: space.sm, gap: space.md }} onEndReached={() => { if (q.hasNextPage && !q.isFetchingNextPage) void q.fetchNextPage(); }}
          ListHeaderComponent={rows.length ? <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text variant="caption">{plural(Number(total), 'profesional', 'profesionales')}{filters.region ? ` en ${territory?.regions.find((r) => r.id === filters.region)?.name}` : commune ? ` que ${Number(total) === 1 ? 'atiende' : 'atienden'} en ${commune.name}` : ''}</Text><Text variant="caption">{SORTS.find((s) => s.value === filters.sort)?.label}</Text></View> : undefined}
          ListEmptyComponent={<EmptyState icon="account-search-outline" title="No encontramos profesionales" body="Prueba con otra descripción, amplía la distancia o cambia de comuna." action={count ? 'Quitar filtros' : undefined} onAction={clear} />}
          ListFooterComponent={q.isFetchingNextPage ? <ActivityIndicator color={colors.secondary} /> : undefined}
          renderItem={({ item }) => <ProfessionalCard p={item} category={filters.category} service={filters.service} />} />}
      <Sheet visible={open} onClose={() => setOpen(false)} title="Filtros"><ScrollView contentContainerStyle={{ padding: space.lg, gap: space.lg }}>
        <Select label="Ordenar por" value={filters.sort} options={SORTS} onChange={(v) => set({ sort: v ?? 'relevance' })} />
        <Select label="Categoría" clearable value={filters.category} options={(catalog ?? []).map((c) => ({ value: c.id, label: c.name }))} onChange={(v) => set({ category: v, service: null })} />
        {category ? <Select label="Especialidad" clearable value={filters.service} options={category.services.map((s) => ({ value: s.id, label: s.name }))} onChange={(v) => set({ service: v })} /> : null}
        <Select label="Región" clearable value={filters.region} options={(territory?.regions ?? []).map((r) => ({ value: r.id, label: r.name }))} onChange={(v) => set({ region: v, maxKm: null })} placeholder={commune ? `Según tu comuna (${commune.name})` : 'Todo Chile'} />
        {!filters.region && commune ? <View style={{ gap: space.sm }}><Text variant="label">Distancia máxima</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>{[5, 10, 20, 50].map((k) => <Chip key={k} label={`${k} km`} selected={filters.maxKm === k} onPress={() => set({ maxKm: filters.maxKm === k ? null : k })} />)}</View></View> : null}
        <View style={{ flexDirection: 'row', gap: space.md }}><View style={{ flex: 1 }}><MoneyInput label="Precio mínimo" value={filters.priceMin ?? 0} onChange={(v) => set({ priceMin: v })} /></View><View style={{ flex: 1 }}><MoneyInput label="Precio máximo" value={filters.priceMax ?? 0} onChange={(v) => set({ priceMax: v })} /></View></View>
        <View style={{ gap: space.sm }}><Text variant="label">Calificación mínima</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>{[3, 4, 4.5].map((r) => <Chip key={r} icon="star" label={String(r).replace('.', ',')} selected={filters.minRating === r} onPress={() => set({ minRating: filters.minRating === r ? null : r })} />)}</View></View>
        <View style={{ gap: space.sm }}><Text variant="label">Trabajos completados</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>{[1, 5, 20].map((n) => <Chip key={n} label={`${n} o más`} selected={filters.minJobs === n} onPress={() => set({ minJobs: filters.minJobs === n ? null : n })} />)}</View></View>
        <Select label="Disponible el día" clearable value={filters.weekday} options={WEEKDAYS.map((d, i) => ({ value: i + 1, label: d }))} onChange={(v) => set({ weekday: v })} placeholder="Cualquier día" />
        <Toggle label="Identidad verificada" value={!!filters.identity} onChange={(v) => set({ identity: v })} /><Toggle label="Certificación verificada" value={!!filters.certified} onChange={(v) => set({ certified: v })} />
        <View style={{ flexDirection: 'row', gap: space.sm }}><Button variant="secondary" title="Limpiar" onPress={clear} style={{ flex: 1 }} /><Button testID="apply-filters" title={`Ver ${Number(total)}`} onPress={() => setOpen(false)} style={{ flex: 1 }} /></View></ScrollView></Sheet>
    </Screen>
  );
}
