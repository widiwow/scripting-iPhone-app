import { router } from 'expo-router';
import { View } from 'react-native';
import { signOut, useUpdateAccount } from '@/api/account';
import { errorMessage } from '@/lib/errors';
import { pickImages, publicUrl, upload } from '@/lib/upload';
import { useUser } from '@/store/session';
import { toast } from '@/store/toast';
import { space } from '@/theme';
import { Avatar, Badge, Button, Card, Row, Screen, Text } from './ui';

export function ProfileScreen() {
  const u = useUser();
  const update = useUpdateAccount();
  const photo = async () => { try { const [f] = await pickImages(); if (f) update.mutate({ avatar_path: await upload('avatars', u.id, f) }); } catch (e) { toast(errorMessage(e), 'danger'); } };
  const pro = u.role === 'professional';
  return (
    <Screen title="Perfil">
      <Card style={{ alignItems: 'center', padding: space.xl }}><Avatar name={`${u.first_name} ${u.last_name}`} uri={publicUrl('avatars', u.avatar_path)} size={88} /><Text variant="title">{u.first_name} {u.last_name}</Text><Text variant="caption">{u.email}</Text>{u.is_demo ? <View><Badge label="Cuenta de demostración" tone="warning" /></View> : null}<Button small variant="ghost" title="Cambiar fotografía" loading={update.isPending} onPress={() => void photo()} /></Card>
      {pro ? <Card style={{ gap: 0 }}><Row icon="eye-outline" title="Ver mi perfil público" onPress={() => router.push({ pathname: '/professional/[id]', params: { id: u.id } })} /><Row icon="card-account-details-outline" title="Perfil profesional" subtitle="Descripción, experiencia y cobertura" onPress={() => router.push('/pro/profile')} /><Row icon="tag-multiple-outline" title="Servicios y precios" onPress={() => router.push('/pro/services')} /><Row icon="calendar-clock-outline" title="Disponibilidad" onPress={() => router.push('/pro/availability')} /><Row icon="image-multiple-outline" title="Galería de trabajos" onPress={() => router.push('/pro/portfolio')} /><Row icon="shield-check-outline" title="Verificación" subtitle="Identidad y certificaciones" onPress={() => router.push('/pro/verification')} /></Card> : null}
      <Card style={{ gap: 0 }}><Row icon="account-edit-outline" title="Datos de la cuenta" onPress={() => router.push('/account')} /><Row icon={u.phone_verified_at ? 'phone-check-outline' : 'phone-alert-outline'} title="Teléfono" subtitle={u.phone_verified_at ? 'Verificado' : 'Sin verificar'} onPress={() => router.push('/phone')} />
        {pro ? null : <Row icon="heart-outline" title="Favoritos" onPress={() => router.push('/favorites')} />}<Row icon="credit-card-outline" title={pro ? 'Ingresos y pagos' : 'Pagos y comprobantes'} onPress={() => router.push('/payments')} /><Row icon="bell-outline" title="Notificaciones" onPress={() => router.push('/notifications')} /><Row icon="cog-outline" title="Privacidad y seguridad" subtitle="Apariencia, tus datos y tu cuenta" onPress={() => router.push('/settings')} /></Card>
      <Button testID="sign-out" variant="secondary" icon="logout" title="Cerrar sesión" onPress={() => void signOut()} />
    </Screen>
  );
}
