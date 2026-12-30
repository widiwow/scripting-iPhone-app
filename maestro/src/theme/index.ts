import { useColorScheme, type ViewStyle } from 'react-native';
import { usePreferences } from '@/store/preferences';
import { palettes, type Colors } from './tokens';

export * from './tokens';

export function useTheme() {
  const system = useColorScheme();
  const preference = usePreferences((s) => s.theme);
  const scheme = preference === 'system' ? (system === 'dark' ? 'dark' : 'light') : preference;
  return { scheme, colors: palettes[scheme] } as const;
}

export const softShadow = (c: Colors): ViewStyle => ({ boxShadow: `0px 2px 10px ${c.shadow}0D` });
