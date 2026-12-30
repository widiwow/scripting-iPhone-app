import MapView, { Marker } from 'react-native-maps';
import { useTheme } from '@/theme';
import type { ProMapProps } from './ProMap.types';

/** Un marcador por comuna: nunca se representa el domicilio del profesional. */
export function ProMap({ pins, center, onSelect }: ProMapProps) {
  const { colors, scheme } = useTheme();
  return <MapView style={{ flex: 1 }} userInterfaceStyle={scheme} initialRegion={{ latitude: center.lat, longitude: center.lng, latitudeDelta: 0.25, longitudeDelta: 0.25 }}>
    {pins.map((p) => <Marker key={p.id} identifier={p.id} coordinate={{ latitude: p.lat, longitude: p.lng }} pinColor={colors.secondary} title={p.commune} description={`${p.items.length} disponibles`} onPress={() => onSelect(p.id)} />)}
  </MapView>;
}
