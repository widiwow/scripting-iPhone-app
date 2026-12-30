import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { compactMoney } from '@/lib/format';
import { radius, space, useTheme } from '@/theme';
import { Text } from './Text';

/** Barras de una sola serie: al tocar una se muestra su valor exacto. */
export function BarChart({ data, format, title }: { data: { label: string; value: number }[]; format: (n: number) => string; title: string }) {
  const { colors } = useTheme();
  const [active, setActive] = useState(data.length - 1);
  const max = Math.max(...data.map((d) => d.value), 1);
  const current = data[active];
  return (
    <View style={{ gap: space.md }}>
      <View><Text variant="caption">{title}{current ? ` · ${current.label}` : ''}</Text><Text variant="title">{format(current?.value ?? 0)}</Text></View>
      <View style={{ height: 148 }}>
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, borderTopWidth: 1, borderColor: colors.border }}><Text variant="caption" style={{ fontSize: 11 }}>{compactMoney(max).replace('$', format(0).startsWith('$') ? '$' : '')}</Text></View>
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'flex-end', borderBottomWidth: 1, borderBottomColor: colors.border }}>
          {data.map((d, i) => <Pressable key={d.label} accessibilityRole="button" accessibilityLabel={`${d.label}: ${format(d.value)}`} onPress={() => setActive(i)} onHoverIn={() => setActive(i)} style={{ flex: 1, height: '100%', justifyContent: 'flex-end', alignItems: 'center' }}>
            <View style={{ width: '56%', maxWidth: 44, height: Math.max((d.value / max) * 116, d.value > 0 ? 4 : 0), backgroundColor: colors.secondary, opacity: i === active ? 1 : 0.4, borderTopLeftRadius: radius.sm / 2.5, borderTopRightRadius: radius.sm / 2.5 }} /></Pressable>)}
        </View>
      </View>
      <View style={{ flexDirection: 'row', marginTop: -6 }}>{data.map((d, i) => <Text key={d.label} variant={i === active ? 'label' : 'caption'} center style={{ flex: 1 }}>{d.label}</Text>)}</View>
    </View>
  );
}
