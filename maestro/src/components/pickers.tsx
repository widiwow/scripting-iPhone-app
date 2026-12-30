import { Image } from 'expo-image';
import { Pressable, View } from 'react-native';
import { useTerritory } from '@/api/catalog';
import { errorMessage } from '@/lib/errors';
import { pickImages, type LocalFile } from '@/lib/upload';
import { toast } from '@/store/toast';
import { radius, space, useTheme } from '@/theme';
import { Field, Icon, Select, Text } from './ui';

export function CommunePicker({ region, commune, onRegion, onCommune, errors = {} }: { region: number | null | undefined; commune: number | null | undefined; onRegion: (r: number | null) => void; onCommune: (c: number | null) => void; errors?: { region?: string; commune?: string } }) {
  const { data } = useTerritory();
  const current = region ?? data?.communes.find((c) => c.id === commune)?.region_id;
  return <>
    <Select label="Región" value={current} options={(data?.regions ?? []).map((r) => ({ value: r.id, label: r.name }))} onChange={(v) => { onRegion(v); onCommune(null); }} error={errors.region} />
    <Select label="Comuna" value={commune} options={(data?.communes ?? []).filter((c) => c.region_id === current).map((c) => ({ value: c.id, label: c.name }))} onChange={onCommune}
      placeholder={current ? 'Seleccionar' : 'Elige primero la región'} error={errors.commune} />
  </>;
}
export function PhotoPicker({ files, onChange, max = 6, label = 'Fotografías (opcional)' }: { files: LocalFile[]; onChange: (f: LocalFile[]) => void; max?: number; label?: string }) {
  const { colors } = useTheme();
  const add = () => void pickImages(max - files.length).then((f) => onChange([...files, ...f].slice(0, max))).catch((e) => toast(errorMessage(e), 'danger'));
  return <Field label={label} hint={`Hasta ${max} imágenes de 8 MB`}><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
    {files.map((f, i) => <View key={f.uri}><Image source={{ uri: f.uri }} style={{ width: 84, height: 84, borderRadius: radius.md }} />
      <Pressable accessibilityRole="button" accessibilityLabel={`Quitar fotografía ${i + 1}`} hitSlop={8} onPress={() => onChange(files.filter((x) => x !== f))} style={{ position: 'absolute', top: 4, right: 4, width: 26, height: 26, borderRadius: 13, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' }}><Icon name="close" size={16} /></Pressable></View>)}
    {files.length < max ? <Pressable accessibilityRole="button" accessibilityLabel="Agregar fotografía" onPress={add} style={{ width: 84, height: 84, borderRadius: radius.md, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.placeholder, alignItems: 'center', justifyContent: 'center', gap: 2 }}>
      <Icon name="camera-plus-outline" color="secondary" /><Text variant="caption">Agregar</Text></Pressable> : null}
  </View></Field>;
}
