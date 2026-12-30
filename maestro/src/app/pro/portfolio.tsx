import { Image } from 'expo-image';
import { useState } from 'react';
import { View } from 'react-native';
import { useAddPortfolio, useMyProfile, useRemovePortfolio } from '@/api/professional-account';
import { ask, Button, EmptyState, ErrorState, IconButton, Screen, SkeletonList, Text } from '@/components/ui';
import { errorMessage } from '@/lib/errors';
import { pickImages, publicUrl, upload } from '@/lib/upload';
import { useUser } from '@/store/session';
import { toast } from '@/store/toast';
import { radius, space } from '@/theme';

export default function Portfolio() {
  const u = useUser();
  const { data, isError, refetch } = useMyProfile();
  const add = useAddPortfolio();
  const remove = useRemovePortfolio();
  const [busy, setBusy] = useState(false);
  const create = async () => {
    try { const [f] = await pickImages(); if (!f) return; const title = await ask({ title: 'Describe este trabajo', input: { label: 'Título', required: true }, confirm: 'Agregar' }); if (!title) return; setBusy(true); await add.mutateAsync({ title: title.slice(0, 80), image_path: await upload('portfolio', u.id, f) }); }
    catch (e) { toast(errorMessage(e), 'danger'); } finally { setBusy(false); }
  };
  return <Screen back title="Galería de trabajos" footer={<Button icon="image-plus-outline" title="Agregar trabajo" loading={busy} onPress={() => void create()} />}>{isError ? <ErrorState onRetry={() => void refetch()} /> : !data ? <SkeletonList /> : data.portfolios.length === 0 ? <EmptyState icon="image-multiple-outline" title="Muestra tu trabajo" body="Sube fotografías propias. Evita que aparezcan personas o direcciones." />
    : <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>{data.portfolios.map((w) => <View key={w.id} style={{ flexBasis: '46%', flexGrow: 1, maxWidth: 340, gap: 4 }}><Image source={{ uri: publicUrl('portfolio', w.image_path)! }} style={{ width: '100%', aspectRatio: 4 / 3, borderRadius: radius.md }} accessibilityLabel={w.title} /><View style={{ flexDirection: 'row', alignItems: 'center' }}><Text variant="label" style={{ flex: 1 }}>{w.title}</Text><IconButton name="trash-can-outline" color="danger" label={`Eliminar ${w.title}`} onPress={() => void ask({ title: '¿Eliminar este trabajo?', confirm: 'Eliminar', danger: true }).then((r) => { if (r !== null) remove.mutate(w); })} /></View></View>)}</View>}</Screen>;
}
