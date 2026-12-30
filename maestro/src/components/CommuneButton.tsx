import * as Location from 'expo-location';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useCommune, useTerritory } from '@/api/catalog';
import { nearest } from '@/lib/domain';
import { usePreferences } from '@/store/preferences';
import { toast } from '@/store/toast';
import { space } from '@/theme';
import { CommunePicker } from './pickers';
import { Button, Icon, Sheet, Text } from './ui';

/** Comuna de búsqueda. La ubicación del dispositivo solo se usa para elegir la comuna más cercana. */
export function CommuneButton() {
  const commune = useCommune();
  const { data } = useTerritory();
  const setCommune = usePreferences((s) => s.setCommune);
  const [open, setOpen] = useState(false);
  const [region, setRegion] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const locate = async () => {
    setBusy(true);
    try {
      const { granted } = await Location.requestForegroundPermissionsAsync();
      if (!granted) return toast('Sin permiso de ubicación. Elige tu comuna manualmente.', 'info');
      const { coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const c = nearest(data?.communes ?? [], { lat: coords.latitude, lng: coords.longitude });
      if (c) { setCommune(c.id); setOpen(false); toast(`Buscando en ${c.name}`); }
    } catch { toast('No pudimos obtener tu ubicación.', 'danger'); } finally { setBusy(false); }
  };
  return <>
    <Pressable accessibilityRole="button" accessibilityLabel={`Ubicación: ${commune?.name ?? 'sin seleccionar'}. Cambiar`} onPress={() => { setRegion(null); setOpen(true); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 32, alignSelf: 'flex-start' }}>
      <Icon name="map-marker-outline" size={18} color="secondary" /><Text variant="label" color="secondary">{commune?.name ?? 'Elegir comuna'}</Text><Icon name="chevron-down" size={16} color="secondary" /></Pressable>
    <Sheet visible={open} onClose={() => setOpen(false)} title="¿Dónde necesitas el servicio?"><View style={{ padding: space.lg, gap: space.lg }}>
      <Button variant="secondary" icon="crosshairs-gps" title="Usar mi ubicación" loading={busy} onPress={() => void locate()} />
      <CommunePicker region={region} commune={region ? null : commune?.id} onRegion={setRegion} onCommune={(c) => { if (c) { setCommune(c); setOpen(false); } }} /></View></Sheet></>;
}
