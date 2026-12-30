import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { useEffect, type ReactNode } from 'react';
import { ActivityIndicator, Platform, Pressable, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import type { Tone } from '@/lib/domain';
import { initials } from '@/lib/format';
import { radius, softShadow, space, useTheme, type Colors } from '@/theme';
import { Text } from './Text';

export type IconName = keyof typeof MaterialCommunityIcons.glyphMap;
export function Icon({ name, size = 22, color = 'text' }: { name: IconName; size?: number; color?: keyof Colors }) {
  const { colors } = useTheme();
  return <MaterialCommunityIcons name={name} size={size} color={colors[color]} />;
}

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
interface ButtonProps { title: string; onPress: () => void; variant?: ButtonVariant; icon?: IconName; loading?: boolean; disabled?: boolean; small?: boolean; style?: StyleProp<ViewStyle>; testID?: string }
export function Button({ title, onPress, variant = 'primary', icon, loading, disabled, small, style, testID }: ButtonProps) {
  const { colors } = useTheme();
  const v = {
    primary: { bg: colors.primary, fg: 'onPrimary', border: colors.primary }, secondary: { bg: colors.surface, fg: 'text', border: colors.border },
    ghost: { bg: 'transparent', fg: 'secondary', border: 'transparent' }, danger: { bg: colors.dangerSoft, fg: 'danger', border: colors.dangerSoft },
  }[variant] as { bg: string; fg: keyof Colors; border: string };
  const off = disabled || loading;
  return (
    <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={title} accessibilityState={{ disabled: !!off, busy: !!loading }} disabled={off}
      onPress={() => { if (Platform.OS !== 'web' && variant === 'primary') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); onPress(); }}
      style={({ pressed }) => [{
        minHeight: small ? 40 : 52, paddingHorizontal: small ? space.md : space.lg, borderRadius: small ? radius.sm : radius.md, borderWidth: 1,
        backgroundColor: v.bg, borderColor: v.border, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm,
        opacity: disabled ? 0.45 : pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.98 : 1 }],
      }, style]}>
      {loading ? <ActivityIndicator size="small" color={colors[v.fg]} /> : icon ? <Icon name={icon} size={small ? 17 : 20} color={v.fg} /> : null}
      <Text variant={small ? 'label' : 'strong'} color={v.fg} numberOfLines={1} style={{ flexShrink: 1 }}>{title}</Text>
    </Pressable>
  );
}

export function IconButton({ name, label, onPress, color, badge }: { name: IconName; label: string; onPress: () => void; color?: keyof Colors; badge?: number }) {
  const { colors } = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={badge ? `${label}, ${badge} sin leer` : label} onPress={onPress} hitSlop={4}
      style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
      <Icon name={name} color={color} size={24} />
      {badge ? <View style={{ position: 'absolute', top: 6, right: 4, minWidth: 17, height: 17, borderRadius: 9, backgroundColor: colors.danger, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 }}>
        <Text style={{ fontSize: 10.5, lineHeight: 13, color: colors.surface }}>{badge > 9 ? '9+' : badge}</Text></View> : null}
    </Pressable>
  );
}

const cardStyle = (c: Colors): ViewStyle => ({ backgroundColor: c.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: c.border, padding: space.lg, gap: space.sm, ...softShadow(c) });
export function Card({ children, onPress, style, label, testID }: { children: ReactNode; onPress?: () => void; style?: StyleProp<ViewStyle>; label?: string; testID?: string }) {
  const { colors } = useTheme();
  const card = cardStyle(colors);
  if (!onPress) return <View testID={testID} style={[card, style]}>{children}</View>;
  return <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
    style={({ pressed }) => [card, pressed && { opacity: 0.88, transform: [{ scale: 0.992 }] }, style]}>{children}</Pressable>;
}

const toneColors: Record<Tone, [keyof Colors, keyof Colors]> = {
  neutral: ['surfaceAlt', 'textMuted'], info: ['infoSoft', 'info'], success: ['successSoft', 'success'], warning: ['warningSoft', 'warning'], danger: ['dangerSoft', 'danger'],
};
export function Badge({ label, tone = 'neutral', icon }: { label: string; tone?: Tone; icon?: IconName }) {
  const { colors } = useTheme();
  const [bg, fg] = toneColors[tone];
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', backgroundColor: colors[bg], borderRadius: radius.pill, paddingHorizontal: 9, paddingVertical: 4 }}>
    {icon ? <Icon name={icon} size={13} color={fg} /> : null}<Text variant="label" color={fg} style={{ fontSize: 12, lineHeight: 15 }}>{label}</Text></View>;
}

export function Chip({ label, selected, onPress, icon }: { label: string; selected?: boolean; onPress: () => void; icon?: IconName }) {
  const { colors } = useTheme();
  return <Pressable accessibilityRole="button" accessibilityState={{ selected: !!selected }} accessibilityLabel={label} onPress={onPress}
    style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 40, paddingHorizontal: 14, borderRadius: radius.pill, borderWidth: 1, opacity: pressed ? 0.7 : 1,
      borderColor: selected ? colors.primary : colors.border, backgroundColor: selected ? colors.primary : colors.surface })}>
    {icon ? <Icon name={icon} size={16} color={selected ? 'onPrimary' : 'textMuted'} /> : null}
    <Text variant="label" color={selected ? 'onPrimary' : 'text'}>{label}</Text></Pressable>;
}

export function Avatar({ name, uri, size = 48 }: { name: string; uri?: string | null; size?: number }) {
  const { colors } = useTheme();
  const box = { width: size, height: size, borderRadius: size / 2.6 };
  if (uri) return <Image source={{ uri }} style={box} contentFit="cover" transition={150} accessibilityLabel={`Fotografía de ${name}`} />;
  return <View style={[box, { backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' }]}>
    <Text variant="strong" color="secondary" style={{ fontSize: size * 0.34, lineHeight: size * 0.44 }}>{initials(name)}</Text></View>;
}

export function Rating({ value, count }: { value: number; count?: number }) {
  if (count === 0) return <Text variant="caption">Sin reseñas aún</Text>;
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }} accessible accessibilityLabel={`Calificación ${value} de 5`}>
    <Icon name="star" size={16} color="accent" /><Text variant="label">{Number(value).toFixed(1).replace('.', ',')}</Text>
    {count != null ? <Text variant="caption">({count})</Text> : null}</View>;
}
export function Stars({ value, onChange, label }: { value: number; onChange?: (n: number) => void; label: string }) {
  return <View style={{ flexDirection: 'row' }} accessibilityLabel={`${label}: ${value} de 5`}>
    {[1, 2, 3, 4, 5].map((n) => onChange
      ? <Pressable key={n} accessibilityRole="button" accessibilityLabel={`${label}: ${n} de 5`} onPress={() => onChange(n)} style={{ padding: 6 }}><Icon name={n <= value ? 'star' : 'star-outline'} size={30} color="accent" /></Pressable>
      : <Icon key={n} name={n <= Math.round(value) ? 'star' : 'star-outline'} size={16} color="accent" />)}</View>;
}

export function Skeleton({ height = 16, width = '100%', style }: { height?: number; width?: number | `${number}%`; style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const o = useSharedValue(1);
  useEffect(() => { if (!reduced) o.value = withRepeat(withTiming(0.45, { duration: 750 }), -1, true); }, [o, reduced]);
  const animated = useAnimatedStyle(() => ({ opacity: o.value }));
  return <Animated.View style={[{ height, width, borderRadius: radius.sm, backgroundColor: colors.border }, animated, style]} />;
}
export const SkeletonList = ({ count = 3 }: { count?: number }) => <View accessibilityLabel="Cargando" style={{ gap: space.md }}>
  {Array.from({ length: count }, (_, i) => <Card key={i}><View style={{ flexDirection: 'row', gap: space.md }}><Skeleton width={52} height={52} /><View style={{ flex: 1, gap: 8 }}><Skeleton width="60%" /><Skeleton width="85%" height={12} /><Skeleton width="40%" height={12} /></View></View></Card>)}</View>;

export function EmptyState({ icon, title, body, action, onAction }: { icon: IconName; title: string; body: string; action?: string; onAction?: () => void }) {
  const { colors } = useTheme();
  return <View style={{ alignItems: 'center', paddingVertical: 44, paddingHorizontal: space.xl, gap: space.sm }}>
    <View style={{ width: 68, height: 68, borderRadius: 24, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center', marginBottom: space.xs }}><Icon name={icon} size={30} color="secondary" /></View>
    <Text variant="heading" center>{title}</Text><Text color="textMuted" center style={{ maxWidth: 380 }}>{body}</Text>
    {action && onAction ? <Button small variant="secondary" title={action} onPress={onAction} style={{ marginTop: space.sm }} /> : null}</View>;
}
export const ErrorState = ({ onRetry }: { onRetry: () => void }) => <EmptyState icon="cloud-off-outline" title="No pudimos cargar esta información" body="Revisa tu conexión e inténtalo nuevamente." action="Reintentar" onAction={onRetry} />;

export function Notice({ icon = 'information-outline', tone = 'info', children }: { icon?: IconName; tone?: Tone; children: ReactNode }) {
  const { colors } = useTheme();
  const [bg, fg] = toneColors[tone];
  return <View style={{ flexDirection: 'row', gap: space.sm, backgroundColor: colors[bg], borderRadius: radius.md, padding: space.md }}><Icon name={icon} size={19} color={fg} />
    <Text variant="label" color={fg} style={{ flex: 1, lineHeight: 19 }}>{children}</Text></View>;
}
export function Section({ title, action, onAction, children }: { title: string; action?: string; onAction?: () => void; children: ReactNode }) {
  return <View style={{ gap: space.md }}><View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><Text variant="heading">{title}</Text>
    {action && onAction ? <Pressable accessibilityRole="button" onPress={onAction} hitSlop={12}><Text variant="label" color="secondary">{action}</Text></Pressable> : null}</View>{children}</View>;
}
export function Row({ icon, title, subtitle, onPress, right, danger, testID }: { icon?: IconName; title: string; subtitle?: string | null; onPress?: () => void; right?: ReactNode; danger?: boolean; testID?: string }) {
  const { colors } = useTheme();
  const inner = <>{icon ? <Icon name={icon} color={danger ? 'danger' : 'secondary'} /> : null}
    <View style={{ flex: 1 }}><Text variant="strong" color={danger ? 'danger' : 'text'}>{title}</Text>{subtitle ? <Text variant="caption">{subtitle}</Text> : null}</View>
    {right ?? (onPress ? <Icon name="chevron-right" color="placeholder" /> : null)}</>;
  const style: ViewStyle = { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 54, paddingVertical: space.sm, borderBottomWidth: 1, borderBottomColor: colors.border };
  return onPress ? <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={title} onPress={onPress} style={({ pressed }) => [style, pressed && { opacity: 0.6 }]}>{inner}</Pressable> : <View style={style}>{inner}</View>;
}
export function Line({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space.md }}><Text variant={strong ? 'strong' : 'body'} color={strong ? 'text' : 'textMuted'}>{label}</Text>
    <Text variant={strong ? 'heading' : 'body'} style={{ flexShrink: 1, textAlign: 'right' }}>{value}</Text></View>;
}
export function Stat({ label, value, onPress, tone }: { label: string; value: string | number; onPress?: () => void; tone?: Tone }) {
  return <Card onPress={onPress} label={`${label}: ${value}`} style={{ flexGrow: 1, flexBasis: '44%', padding: space.md, gap: 2 }}>
    <Text variant="caption">{label}</Text><Text variant="title" color={tone ? toneColors[tone][1] : 'text'} numberOfLines={1} adjustsFontSizeToFit>{value}</Text></Card>;
}
