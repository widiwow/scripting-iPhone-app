import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useCatalog, useCommune } from '@/api/catalog';
import { useTopProfessionals } from '@/api/professionals';
import { CompactProfessional } from '@/components/cards';
import { CommuneButton } from '@/components/CommuneButton';
import { ProMap } from '@/components/ProMap';
import type { Pin } from '@/components/ProMap.types';
import { Chip, Screen, Text } from '@/components/ui';
import { plural } from '@/lib/format';
import { space } from '@/theme';

export default function MapScreen() {
  const params = useLocalSearchParams<{ category?: string }>();
  const commune = useCommune();
  const { data: catalog } = useCatalog();
  const [category, setCategory] = useState<number | null>(params.category ? Number(params.category) : null);
  const [selected, setSelected] = useState<string | null>(null);
  const { data } = useTopProfessionals({ category, commune: commune?.id ?? null, sort: 'distance' }, 50);
  const pins = useMemo(() => {
    const map = new Map<string, Pin>();
    for (const p of data ?? []) { const pin = map.get(p.commune) ?? { id: p.commune, commune: p.commune, lat: p.lat, lng: p.lng, items: [] }; pin.items.push(p); map.set(p.commune, pin); }
    return [...map.values()];
  }, [data]);
  const current = pins.find((p) => p.id === selected);
  const list = current?.items ?? data ?? [];
  return (
    <Screen back title="Mapa" scroll={false} right={<View style={{ justifyContent: 'center' }}><CommuneButton /></View>}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ gap: space.sm, padding: space.md }}><Chip label="Todas" selected={!category} onPress={() => setCategory(null)} />{catalog?.filter((c) => c.is_active).map((c) => <Chip key={c.id} label={c.name} selected={c.id === category} onPress={() => { setCategory(c.id); setSelected(null); }} />)}</ScrollView>
      <View style={{ flex: 1 }}>{commune ? <ProMap key={commune.id} pins={pins} center={commune} selected={selected} onSelect={(id) => setSelected(id === selected ? null : id)} /> : <Text center color="textMuted" style={{ padding: space.xl }}>Elige una comuna para ver el mapa.</Text>}</View>
      <View style={{ paddingVertical: space.md, gap: space.sm }}><Text variant="caption" style={{ paddingHorizontal: space.lg }}>{plural(list.length, 'profesional', 'profesionales')}{current ? ` en ${current.commune}` : ` que ${list.length === 1 ? 'atiende' : 'atienden'} en ${commune?.name ?? 'tu zona'}`}. La ubicación es aproximada, por comuna.</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.md, paddingHorizontal: space.lg, paddingBottom: space.sm }}>{list.map((p) => <CompactProfessional key={p.id} p={p} />)}</ScrollView></View>
    </Screen>
  );
}
