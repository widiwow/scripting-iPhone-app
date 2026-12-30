import { router } from 'expo-router';
import { View } from 'react-native';
import { useFavorites, useToggleFavorite } from '@/api/professionals';
import { Avatar, Badge, Card, EmptyState, ErrorState, IconButton, Rating, Screen, SkeletonList, Text } from '@/components/ui';
import { publicUrl } from '@/lib/upload';
import { space } from '@/theme';
export default function Favorites() {
  const { data, isPending, isError, refetch } = useFavorites();
  const toggle = useToggleFavorite();
  const rows = data?.filter((f) => f.professional_profiles) ?? [];
  return <Screen back title="Favoritos" onRefresh={refetch}>{isPending ? <SkeletonList /> : isError ? <ErrorState onRetry={() => void refetch()} /> : rows.length === 0 ? <EmptyState icon="heart-outline" title="Sin favoritos" body="Guarda profesionales para encontrarlos rápido." action="Buscar profesionales" onAction={() => router.navigate('/client/search')} />
    : <View style={{ gap: space.sm }}>{rows.map(({ professional_id: id, professional_profiles: p }) => <View key={id} style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}><Card label={p.display_name} onPress={() => router.push({ pathname: '/professional/[id]', params: { id } })} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md }}><Avatar name={p.display_name} uri={publicUrl('avatars', p.avatar_path)} /><View style={{ flex: 1 }}><Text variant="strong">{p.display_name}</Text><Text variant="caption" numberOfLines={1}>{p.headline}</Text><Rating value={p.rating_avg} count={p.rating_count} /></View>{p.is_demo ? <Badge label="Demo" tone="warning" /> : null}</Card><IconButton name="heart" color="danger" label={`Quitar a ${p.display_name} de favoritos`} onPress={() => toggle.mutate({ id, on: false })} /></View>)}</View>}</Screen>;
}
