import { Image } from 'expo-image';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import type { ProfessionalHit } from '@/api/professionals';
import { useToggleFavorite } from '@/api/professionals';
import type { BookingRow } from '@/api/work';
import { bookingStatus } from '@/lib/domain';
import { money, shortDate } from '@/lib/format';
import { publicUrl, signedUrl, type Bucket } from '@/lib/upload';
import { radius, space, useTheme } from '@/theme';
import { Avatar, Badge, Button, Card, Icon, IconButton, Rating, Skeleton, Text } from './ui';

/** Identidad y competencias tienen insignias distintas; los perfiles ficticios se rotulan siempre. */
export function TrustBadges({ identity, certified, demo, level = 0 }: { identity: boolean; certified: boolean; demo: boolean; level?: number }) {
  const s = demo ? ' (demo)' : '';
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
    {demo ? <Badge label="Perfil de demostración" tone="warning" icon="flask-outline" /> : null}
    {identity ? <Badge label={`Identidad${s}`} tone="success" icon="shield-account-outline" /> : <Badge label="Identidad sin verificar" icon="shield-off-outline" />}
    {certified ? <Badge label={`Certificación${s}`} tone="info" icon="certificate-outline" /> : null}
    {level >= 5 ? <Badge label={`Con historial${s}`} icon="history" /> : null}</View>;
}

export function ProfessionalCard({ p, category, service }: { p: ProfessionalHit; category?: number | null; service?: number | null }) {
  const favorite = useToggleFavorite();
  const open = () => router.push({ pathname: '/professional/[id]', params: { id: p.id } });
  return (
    <Card testID="professional-card" style={{ gap: space.md }}>
      <View style={{ flexDirection: 'row', gap: space.md }}>
        <Pressable accessibilityRole="button" accessibilityLabel={`Perfil de ${p.display_name}`} onPress={open} style={{ flex: 1, flexDirection: 'row', gap: space.md }}>
          <Avatar name={p.display_name} uri={publicUrl('avatars', p.avatar_path)} size={58} />
          <View style={{ flex: 1, gap: 2 }}><Text variant="strong" numberOfLines={1}>{p.display_name}</Text><Text variant="caption" numberOfLines={1}>{p.headline || p.main_category}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', columnGap: space.sm }}><Rating value={p.rating_avg} count={p.rating_count} /><Text variant="caption">{p.commune}{p.distance_km != null ? ` · ${p.distance_km < 1 ? 'en tu comuna' : `aprox. ${Math.round(p.distance_km)} km`}` : ''}</Text></View></View>
        </Pressable>
        <IconButton name={p.is_favorite ? 'heart' : 'heart-outline'} color={p.is_favorite ? 'danger' : 'textMuted'} label={p.is_favorite ? 'Quitar de favoritos' : 'Guardar en favoritos'} onPress={() => favorite.mutate({ id: p.id, on: !p.is_favorite })} />
      </View>
      {p.is_sponsored ? <Text variant="caption">Patrocinado</Text> : null}
      <TrustBadges identity={p.identity_verified} certified={p.certification_verified} demo={p.is_demo} level={p.verification_level} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}><View style={{ flex: 1 }}><Text variant="caption">Desde</Text><Text variant="heading">{money(p.price_from)}</Text></View>
        <Button small variant="secondary" title="Ver perfil" onPress={open} /><Button small title="Presupuesto" onPress={() => router.push({ pathname: '/request/new', params: { professional: p.id, ...(service ? { service } : {}), ...(category ? { category } : {}) } })} /></View>
    </Card>
  );
}
export function CompactProfessional({ p }: { p: ProfessionalHit }) {
  return <Card label={`Perfil de ${p.display_name}`} onPress={() => router.push({ pathname: '/professional/[id]', params: { id: p.id } })} style={{ width: 176, gap: 6 }}>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Avatar name={p.display_name} uri={publicUrl('avatars', p.avatar_path)} size={52} />{p.is_demo ? <Badge label="Demo" tone="warning" /> : null}</View>
    <Text variant="strong" numberOfLines={1}>{p.display_name}</Text><Text variant="caption" numberOfLines={1}>{p.main_category} · {p.commune}</Text><Rating value={p.rating_avg} count={p.rating_count} /><Text variant="label">Desde {money(p.price_from)}</Text></Card>;
}
export function BookingCard({ b, as }: { b: BookingRow; as: 'client' | 'professional' }) {
  const s = bookingStatus[b.status];
  return <Card testID="booking-card" label={`${b.service_name}, ${s.label}`} onPress={() => router.push({ pathname: '/booking/[id]', params: { id: b.id } })}>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><Badge label={s.label} tone={s.tone} /><Text variant="caption">{b.code}</Text></View>
    <Text variant="strong">{b.service_name}</Text>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space.sm }}><Text variant="caption" numberOfLines={1} style={{ flexShrink: 1 }}>{as === 'client' ? b.professional_name : b.client_name} · {shortDate(b.scheduled_date)}</Text><Text variant="label">{money(as === 'client' ? b.total : b.professional_net)}</Text></View></Card>;
}

function PrivatePhoto({ bucket, path, onOpen }: { bucket: Bucket; path: string; onOpen: (url: string) => void }) {
  const { data } = useQuery({ queryKey: ['signed', bucket, path], staleTime: 500_000, queryFn: () => signedUrl(bucket, path) });
  if (!data) return <Skeleton width={104} height={104} />;
  return <Pressable accessibilityRole="imagebutton" accessibilityLabel="Ampliar fotografía" onPress={() => onOpen(data)}><Image source={{ uri: data }} style={{ width: 104, height: 104, borderRadius: radius.md }} contentFit="cover" /></Pressable>;
}
export function PhotoStrip({ bucket, paths }: { bucket: Bucket; paths: string[] }) {
  const { colors } = useTheme();
  const [open, setOpen] = useState<string | null>(null);
  if (paths.length === 0) return null;
  return <><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>{paths.map((p) => <PrivatePhoto key={p} bucket={bucket} path={p} onOpen={setOpen} />)}</ScrollView>
    <Modal visible={!!open} transparent animationType="fade" onRequestClose={() => setOpen(null)}><Pressable accessibilityRole="button" accessibilityLabel="Cerrar fotografía" onPress={() => setOpen(null)} style={{ flex: 1, backgroundColor: colors.overlay, padding: space.lg }}>
      {open ? <Image source={{ uri: open }} style={{ flex: 1 }} contentFit="contain" /> : null}</Pressable></Modal></>;
}
export function PriceBreakdown({ q }: { q: { labor: number; materials: number; extras: number; total?: number | null } }) {
  const line = (l: string, n: number, strong?: boolean) => <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text variant={strong ? 'strong' : 'body'} color={strong ? 'text' : 'textMuted'}>{l}</Text><Text variant={strong ? 'heading' : 'body'}>{money(n)}</Text></View>;
  return <View style={{ gap: 4 }}>{line('Mano de obra', q.labor)}{line('Materiales', q.materials)}{q.extras ? line('Costos adicionales', q.extras) : null}{line('Total', q.labor + q.materials + q.extras, true)}</View>;
}
export function SandboxNotice() { return <View><Badge label="Modo de prueba: no se mueve dinero real" tone="warning" icon="flask-outline" /></View>; }
export const CategoryIcon = ({ name, size = 26 }: { name: string; size?: number }) => <Icon name={name as never} size={size} color="secondary" />;
