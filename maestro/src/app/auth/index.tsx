import { router } from 'expo-router';
import { View } from 'react-native';
import { Button, Icon, Screen, Text, type IconName } from '@/components/ui';
import { Logo } from '@/components/Logo';
import { space, useTheme } from '@/theme';

const points: [IconName, string, string][] = [
  ['shield-check-outline', 'Verificación transparente', 'Identidad y credenciales se revisan por separado y ves qué está acreditado.'],
  ['file-compare', 'Compara presupuestos', 'Mano de obra, materiales y plazos claros antes de decidir.'],
  ['message-check-outline', 'Todo en un solo lugar', 'Conversación, avance del trabajo, pagos y reseñas quedan registrados.'],
];
export default function Welcome() {
  const { colors } = useTheme();
  return (
    <Screen footer={<><Button testID="go-sign-up" title="Crear cuenta" onPress={() => router.push('/auth/sign-up')} /><Button testID="go-sign-in" variant="secondary" title="Ya tengo cuenta" onPress={() => router.push('/auth/sign-in')} /></>}>
      <View style={{ gap: space.lg, paddingTop: 48 }}><Logo size={64} />
        <View style={{ gap: space.sm }}><Text variant="display">Encuentra a tu maestro de confianza</Text><Text color="textMuted">Gasfíteres, electricistas, técnicos y más, cerca de tu casa.</Text></View></View>
      <View style={{ gap: space.xl, marginTop: space.sm }}>{points.map(([icon, t, b]) => <View key={t} style={{ flexDirection: 'row', gap: space.lg }}>
        <View style={{ width: 46, height: 46, borderRadius: 16, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} color="secondary" /></View>
        <View style={{ flex: 1, gap: 2 }}><Text variant="strong">{t}</Text><Text color="textMuted">{b}</Text></View></View>)}</View>
    </Screen>
  );
}
