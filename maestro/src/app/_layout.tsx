import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import * as Notifications from 'expo-notifications';
import { router, SplashScreen, Stack, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { queryClient } from '@/api/client';
import { useLiveUpdates } from '@/api/inbox';
import { signOut } from '@/api/account';
import { Button, DialogHost, EmptyState, Screen, ToastHost } from '@/components/ui';
import { registerPush } from '@/lib/push';
import { isConfigured } from '@/lib/supabase';
import { startSession, useSession } from '@/store/session';
import { useTheme } from '@/theme';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fonts, fontError] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold });
  const ready = useSession((s) => s.ready);
  useEffect(startSession, []);
  const loaded = ready && (fonts || !!fontError);
  useEffect(() => { if (loaded) void SplashScreen.hideAsync(); }, [loaded]);
  if (!loaded) return null;
  return <QueryClientProvider client={queryClient}><SafeAreaProvider><App /></SafeAreaProvider></QueryClientProvider>;
}

function App() {
  const { colors, scheme } = useTheme();
  const { session, user, loadError, refresh } = useSession();
  useLiveUpdates();
  useEffect(() => {
    if (Platform.OS === 'web' || !user) return;
    void registerPush(false).catch(() => undefined);
    const sub = Notifications.addNotificationResponseReceivedListener((r) => {
      const link = r.notification.request.content.data?.link;
      if (typeof link === 'string' && link.startsWith('/')) router.push(link as Href);
    });
    return () => sub.remove();
  }, [user]);

  if (!isConfigured) return <Screen><EmptyState icon="cog-outline" title="Falta configurar MAESTRO" body="Define EXPO_PUBLIC_SUPABASE_URL y EXPO_PUBLIC_SUPABASE_KEY en el archivo .env y reinicia la aplicación." /></Screen>;
  if (session && !user && loadError) return <Screen><EmptyState icon="cloud-off-outline" title="No pudimos cargar tu cuenta" body="Revisa tu conexión e inténtalo nuevamente." action="Reintentar" onAction={() => void refresh()} /></Screen>;
  if (session && user && user.status !== 'active') return <Screen><EmptyState icon="account-lock-outline" title="Cuenta suspendida" body="Escríbenos a soporte para revisar tu caso." /><Button variant="secondary" title="Cerrar sesión" onPress={() => void signOut()} /></Screen>;

  const role = session && user ? user.role : null;
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background }, animation: Platform.OS === 'android' ? 'fade_from_bottom' : 'default' }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="legal/[doc]" />
        <Stack.Protected guard={!role}><Stack.Screen name="auth" /></Stack.Protected>
        <Stack.Protected guard={role === 'client'}>
          <Stack.Screen name="client" /><Stack.Screen name="request/new" /><Stack.Screen name="pay/[booking]" /><Stack.Screen name="review/[booking]" /><Stack.Screen name="favorites" /><Stack.Screen name="map" />
        </Stack.Protected>
        <Stack.Protected guard={role === 'professional'}><Stack.Screen name="work" /><Stack.Screen name="pro" /><Stack.Screen name="quote/[request]" /></Stack.Protected>
        <Stack.Protected guard={role === 'admin'}><Stack.Screen name="admin" /></Stack.Protected>
        <Stack.Protected guard={!!role}>
          <Stack.Screen name="professional/[id]" /><Stack.Screen name="request/[id]" /><Stack.Screen name="booking/[id]" /><Stack.Screen name="dispute/[booking]" /><Stack.Screen name="chat/[id]" />
          <Stack.Screen name="receipt/[id]" /><Stack.Screen name="notifications" /><Stack.Screen name="payments" /><Stack.Screen name="account" /><Stack.Screen name="phone" /><Stack.Screen name="settings" />
        </Stack.Protected>
      </Stack>
      <DialogHost /><ToastHost />
    </View>
  );
}
