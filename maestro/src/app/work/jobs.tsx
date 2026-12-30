import { useState } from 'react';
import { View } from 'react-native';
import { useBookings } from '@/api/work';
import { BookingCard } from '@/components/cards';
import { Chip, EmptyState, ErrorState, Screen, SkeletonList } from '@/components/ui';
import { isClosed } from '@/lib/domain';
import { space } from '@/theme';

export default function Jobs() {
  const [closed, setClosed] = useState(false);
  const { data, isPending, isError, refetch } = useBookings();
  const rows = data?.filter((b) => isClosed(b.status) === closed) ?? [];
  if (!closed) rows.sort((a, b) => a.scheduled_date.localeCompare(b.scheduled_date));
  return <Screen title="Trabajos" onRefresh={refetch}><View style={{ flexDirection: 'row', gap: space.sm }}><Chip label="En curso" selected={!closed} onPress={() => setClosed(false)} /><Chip label="Historial" selected={closed} onPress={() => setClosed(true)} /></View>
    {isPending ? <SkeletonList /> : isError ? <ErrorState onRetry={() => void refetch()} /> : rows.length ? <View style={{ gap: space.md }}>{rows.map((b) => <BookingCard key={b.id} b={b} as="professional" />)}</View> : <EmptyState icon="briefcase-outline" title={closed ? 'Sin historial' : 'Sin trabajos en curso'} body="Los presupuestos aceptados aparecerán aquí." />}</Screen>;
}
