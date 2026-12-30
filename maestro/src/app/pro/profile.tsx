import { useState } from 'react';
import { View } from 'react-native';
import { useTerritory } from '@/api/catalog';
import { useMyProfile, useToggleArea, useUpdateProfile } from '@/api/professional-account';
import { CommunePicker } from '@/components/pickers';
import { Button, Chip, ErrorState, goBack, Input, Notice, Screen, Section, Select, SkeletonList, Text, Toggle } from '@/components/ui';
import { distanceKm } from '@/lib/domain';
import { digits } from '@/lib/format';
import { space } from '@/theme';

export default function EditProfile() {
  const { data, isError, refetch } = useMyProfile();
  if (isError) return <Screen back title="Perfil profesional"><ErrorState onRetry={() => void refetch()} /></Screen>;
  return data ? <Form p={data} /> : <Screen back title="Perfil profesional"><SkeletonList /></Screen>;
}
function Form({ p }: { p: NonNullable<ReturnType<typeof useMyProfile>['data']> }) {
  const { data: territory } = useTerritory();
  const save = useUpdateProfile();
  const area = useToggleArea();
  const [v, setV] = useState({ headline: p.headline, bio: p.bio, years_experience: p.years_experience, commune_id: p.commune_id, coverage_radius_km: p.coverage_radius_km, is_published: p.is_published, accepts_urgent: p.accepts_urgent });
  const [region, setRegion] = useState<number | null>(null);
  const set = (patch: Partial<typeof v>) => setV({ ...v, ...patch });
  const missing = [!v.bio.trim() && 'descripción', !v.commune_id && 'comuna', p.professional_services.length === 0 && 'al menos un servicio'].filter(Boolean);
  const home = territory?.communes.find((c) => c.id === v.commune_id);
  const areas = p.service_areas.map((a) => a.commune_id);
  const others = home ? (territory?.communes ?? []).filter((c) => c.id !== home.id && !areas.includes(c.id)).sort((a, b) => distanceKm(home, a) - distanceKm(home, b)) : [];
  return (
    <Screen back title="Perfil profesional" footer={<Button testID="save" title="Guardar cambios" loading={save.isPending} onPress={() => save.mutate({ ...v, headline: v.headline.trim(), bio: v.bio.trim(), is_published: v.is_published && missing.length === 0 }, { onSuccess: goBack })} />}>
      <View style={{ gap: space.lg }}>
        <Toggle label="Perfil publicado" hint={missing.length ? `Falta: ${missing.join(', ')}` : 'Los clientes pueden encontrarte y enviarte solicitudes'} value={v.is_published && missing.length === 0} onChange={(x) => { if (missing.length === 0) set({ is_published: x }); }} />
        <Input label="Título breve" value={v.headline} onChangeText={(headline) => set({ headline })} maxLength={90} placeholder="Gasfíter · filtraciones y calefont" /><Input label="Descripción" multiline value={v.bio} onChangeText={(bio) => set({ bio })} maxLength={1500} placeholder="Tu experiencia, forma de trabajo y garantías" />
        <Input label="Años de experiencia" keyboardType="number-pad" value={v.years_experience ? String(v.years_experience) : ''} onChangeText={(t) => set({ years_experience: Math.min(70, digits(t)) })} hint="Se mostrará como experiencia declarada" /><Toggle label="Acepto trabajos urgentes" value={v.accepts_urgent} onChange={(accepts_urgent) => set({ accepts_urgent })} /></View>
      <Section title="Cobertura"><Notice icon="map-marker-radius-outline">Mostramos tu comuna, nunca tu dirección.</Notice><CommunePicker region={region} commune={v.commune_id} onRegion={setRegion} onCommune={(commune_id) => set({ commune_id })} />
        <Text variant="label">Distancia máxima desde tu comuna</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>{[5, 10, 20, 30, 50, 100].map((k) => <Chip key={k} label={`${k} km`} selected={v.coverage_radius_km === k} onPress={() => set({ coverage_radius_km: k })} />)}</View>
        <Select label="Agregar otra comuna" value={null} options={others.map((c) => ({ value: c.id, label: c.name }))} onChange={(c) => { if (c) area.mutate({ commune: c, on: true }); }} placeholder={home ? 'Seleccionar' : 'Elige primero tu comuna'} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>{areas.map((id) => <Chip key={id} icon="close" label={territory?.communes.find((c) => c.id === id)?.name ?? ''} onPress={() => area.mutate({ commune: id, on: false })} />)}</View></Section>
    </Screen>
  );
}
