import { Text as RNText, type TextProps } from 'react-native';
import { font, useTheme, type Colors } from '@/theme';

const variants = {
  display: { fontFamily: font.bold, fontSize: 28, lineHeight: 34, letterSpacing: -0.6 },
  title: { fontFamily: font.bold, fontSize: 21, lineHeight: 27, letterSpacing: -0.3 },
  heading: { fontFamily: font.semibold, fontSize: 17, lineHeight: 23 },
  body: { fontFamily: font.regular, fontSize: 15, lineHeight: 22 },
  strong: { fontFamily: font.semibold, fontSize: 15, lineHeight: 21 },
  label: { fontFamily: font.medium, fontSize: 13, lineHeight: 18 },
  caption: { fontFamily: font.regular, fontSize: 12.5, lineHeight: 17 },
} as const;
export interface Props extends TextProps { variant?: keyof typeof variants; color?: keyof Colors; center?: boolean }
export function Text({ variant = 'body', color, center, style, ...rest }: Props) {
  const { colors } = useTheme();
  const heading = variant === 'display' || variant === 'title' || variant === 'heading';
  return <RNText accessibilityRole={heading ? 'header' : undefined} maxFontSizeMultiplier={1.6}
    style={[variants[variant], { color: colors[color ?? (variant === 'caption' ? 'textMuted' : 'text')] }, center && { textAlign: 'center' }, style]} {...rest} />;
}
