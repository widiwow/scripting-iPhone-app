import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useCatalog, useCredentialTypes, type Service } from '@/api/catalog';
import { useMyProfile, useSaveService, useVerification } from '@/api/professional-account';
import { Badge, Button, Card, Chip, ErrorState, MoneyInput, Notice, Screen, Sheet, SkeletonList, Text } from '@/components/ui';
import { money, toDay } from '@/lib/format';
import { space } from '@/theme';

export default function Services() {
  const { data: catalog } = useCatalog();
  const profile = useMyProfile();
  const certs = useVerification().data?.certifications;
  const { data: types } = useCredentialTypes();
  const save = useSaveService();
  const [picked, setPicked] = useState<number | null>(null);
  const [edit, setEdit] = useState<{ s: Service; price: number } | null>(null);
  if (profile.isError) return <Screen back title="Servicios y precios"><ErrorState onRetry={() => void profile.refetch()} /></Screen>;
  if (!catalog || !profile.data) return <Screen back title="Servicios y precios"><SkeletonList /></Screen>;
  const mine = new Map(profile.data.professional_services.map((s) => [s.service_id, s.price_from]));
  const today = toDay(new Date());
  const valid = new Set(certs?.filter((c) => c.status === 'approved' && (!c.expires_on || c.expires_on >= today)).map((c) => c.credential_code));
  const allowed = (s: Service) => !s.regulated || s.service_credential_requirements.some((r) => valid.has(r.credential_code));
  const category = catalog.find((c) => c.id === (picked ?? catalog.find((x) => x.services.some((s) => mine.has(s.id)))?.id ?? catalog[0]?.id));
  return (
    <Screen back title="Servicios y precios"><Notice>Indica desde qué precio realizas cada trabajo. Es una referencia: el valor final va en el presupuesto.</Notice>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>{catalog.filter((c) => c.is_active).map((c) => { const n = c.services.filter((s) => mine.has(s.id)).length; return <Chip key={c.id} label={n ? `${c.name} (${n})` : c.name} selected={c.id === category?.id} onPress={() => setPicked(c.id)} />; })}</ScrollView>
      <View style={{ gap: space.sm }}>{category?.services.map((s) => { const price = mine.get(s.id); const ok = allowed(s); return <Card key={s.id}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}><View style={{ flex: 1, gap: 2 }}><Text variant="strong">{s.name}</Text><Text variant="caption">Referencia: {money(s.ref_price_min)} a {money(s.ref_price_max)}</Text>{price != null ? <Text variant="label" color="secondary">Desde {money(price)}</Text> : null}</View>
          {ok ? <Button small variant={price != null ? 'secondary' : 'primary'} title={price != null ? 'Editar' : 'Agregar'} onPress={() => setEdit({ s, price: price ?? s.ref_price_min })} /> : <Button small variant="secondary" icon="lock-outline" title="Acreditar" onPress={() => router.push('/pro/verification')} />}</View>
        {s.regulated ? <><Badge label={ok ? 'Credencial SEC vigente' : 'Exige credencial SEC'} tone={ok ? 'success' : 'warning'} icon="shield-check-outline" />{!ok ? <Text variant="caption">Válidas: {s.service_credential_requirements.map((r) => types?.find((t) => t.code === r.credential_code)?.name.replace(/^.*SEC /, '')).join(', ')}.</Text> : null}</> : null}</Card>; })}</View>
      <Sheet visible={!!edit} onClose={() => setEdit(null)} title={edit?.s.name ?? ''}>{edit ? <View style={{ padding: space.lg, gap: space.lg }}><MoneyInput label="Precio desde" value={edit.price} onChange={(price) => setEdit({ ...edit, price })} error={edit.price < 1000 ? 'Mínimo $1.000' : undefined} /><Button title="Guardar" disabled={edit.price < 1000} loading={save.isPending} onPress={() => save.mutate({ service_id: edit.s.id, price: edit.price }, { onSuccess: () => setEdit(null) })} />{mine.has(edit.s.id) ? <Button variant="danger" title="Dejar de ofrecer" onPress={() => save.mutate({ service_id: edit.s.id, price: null }, { onSuccess: () => setEdit(null) })} /> : null}</View> : null}</Sheet>
    </Screen>
  );
}
