import { router, useRootNavigationState } from 'expo-router';
import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useSession } from '@/store/session';
import { useTheme } from '@/theme';

const HOME = { client: '/client', professional: '/work', admin: '/admin' } as const;

/**
 * Punto de entrada: envía a cada persona a su inicio según el rol.
 * Se usa un efecto y no `<Redirect>` porque al cambiar la sesión las guardas de la
 * pila cambian en el mismo ciclo, y la redirección se perdía antes de que la ruta existiera.
 */
export default function Index() {
  const { colors } = useTheme();
  const role = useSession((s) => (s.session ? s.user?.role : undefined));
  const waiting = useSession((s) => !!s.session && !s.user);
  const navigationKey = useRootNavigationState()?.key;
  useEffect(() => {
    if (waiting || !navigationKey) return;
    const timer = setTimeout(() => router.replace(role ? HOME[role] : '/auth'), 0);
    return () => clearTimeout(timer);
  }, [role, waiting, navigationKey]);
  return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={colors.primary} accessibilityLabel="Cargando" /></View>;
}
