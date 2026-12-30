import { useState } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { useTheme } from '@/theme';
import type { ProMapProps } from './ProMap.types';
import { Icon, Text } from './ui';

const RINGS = [5, 10, 20];
type Spot = { x: number; y: number };
/** Separa etiquetas vecinas para que se puedan leer y tocar. */
function spread<T extends Spot>(spots: T[]): T[] {
  const out = spots.map((s) => ({ ...s }));
  for (let pass = 0; pass < 40; pass++) for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) {
    const a = out[i]!, b = out[j]!; const ox = 74 - Math.abs(a.x - b.x), oy = 46 - Math.abs(a.y - b.y);
    if (ox <= 0 || oy <= 0) continue;
    const axis = ox < oy ? 'x' : 'y'; const shift = (Math.min(ox, oy) / 2 + 0.5) * (a[axis] <= b[axis] ? 1 : -1);
    a[axis] -= shift; b[axis] += shift;
  }
  return out;
}
/** react-native-maps no funciona en web: aquí se dibuja un radar de distancias a escala, sin cartografía. */
export function ProMap({ pins, center, selected, onSelect }: ProMapProps) {
  const { colors } = useTheme();
  const [size, setSize] = useState({ w: 0, h: 0 });
  const range = 24;
  const scale = Math.min(size.w, size.h) / 2 / range;
  const place = (p: { lat: number; lng: number }) => ({ x: size.w / 2 + (p.lng - center.lng) * 111.32 * Math.cos((center.lat * Math.PI) / 180) * scale, y: size.h / 2 - (p.lat - center.lat) * 110.57 * scale });
  const spots = spread(pins.map((pin) => ({ pin, ...place(pin) })).filter(({ x, y }) => x >= 0 && y >= 0 && x <= size.w && y <= size.h));
  return (
    <View style={{ flex: 1, backgroundColor: colors.surfaceAlt, overflow: 'hidden' }} onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      {size.w > 0 ? <><Svg width={size.w} height={size.h} style={{ position: 'absolute' }}>{RINGS.map((r) => <Circle key={r} cx={size.w / 2} cy={size.h / 2} r={r * scale} stroke={colors.secondary} strokeOpacity={0.3} strokeDasharray="4 5" fill="none" />)}</Svg>
        {RINGS.map((r) => <Text key={r} variant="caption" style={{ position: 'absolute', left: size.w / 2 - r * scale * 0.71 - 34, top: size.h / 2 + r * scale * 0.71 - 2 }}>{r} km</Text>)}
        <View style={{ position: 'absolute', left: size.w / 2 - 7, top: size.h / 2 - 7, width: 14, height: 14, borderRadius: 7, backgroundColor: colors.accent, borderWidth: 2, borderColor: colors.surface }} />
        {spots.map(({ pin: p, x, y }) => { const on = p.id === selected;
          return <Pressable key={p.id} accessibilityRole="button" accessibilityLabel={`${p.commune}: ${p.items.length} disponibles`} onPress={() => onSelect(p.id)} style={{ position: 'absolute', left: x - 50, top: y - 34, width: 100, alignItems: 'center' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, borderRadius: 14, paddingHorizontal: 9, paddingVertical: 4, backgroundColor: on ? colors.primary : colors.surface, borderWidth: 1, borderColor: on ? colors.primary : colors.border }}><Icon name="account-hard-hat-outline" size={14} color={on ? 'onPrimary' : 'secondary'} /><Text variant="label" color={on ? 'onPrimary' : 'text'}>{p.items.length}</Text></View><Text variant="caption" numberOfLines={1} style={{ fontSize: 11 }}>{p.commune}</Text></Pressable>; })}</> : null}
    </View>
  );
}
