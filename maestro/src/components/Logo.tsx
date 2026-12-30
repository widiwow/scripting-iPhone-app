import Svg, { Path, Rect } from 'react-native-svg';
import { useTheme } from '@/theme';
/** Techo + M. */
export function Logo({ size = 56 }: { size?: number }) {
  const { colors } = useTheme();
  return <Svg width={size} height={size} viewBox="0 0 64 64" accessibilityLabel="MAESTRO"><Rect width="64" height="64" rx="18" fill="#183B36" stroke={colors.border} strokeWidth="1" />
    <Path d="M13 29 L32 14 L51 29" stroke="#E9A23B" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    <Path d="M18 49 V34 L32 44 L46 34 V49" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" fill="none" /></Svg>;
}
