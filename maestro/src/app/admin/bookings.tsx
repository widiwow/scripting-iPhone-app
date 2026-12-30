import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { useAdminBookings } from '@/api/admin';
import { Badge, Card, EmptyState, ErrorState, Screen, Select, SkeletonList, Text } from '@/components/ui';
import { bookingStatus, type BookingStatus } from '@/lib/domain';
import { longDate, money } from '@/lib/format';
import { space } from '@/theme';

export default function AdminBookings() {
  const [status, setStatus] = useState<BookingStatus | null>(null);
  const { data, isPending, isError, refetch } = useAdminBookings(status);
  return <Screen wide back title="Contrataciones" onRefresh={refetch}><Select label="Estado" clearable value={status} placeholder="Todos" options={(Object.keys(bookingStatus) as BookingStatus[]).map((s) => ({ value: s, label: bookingStatus[s].label }))} onChange={setStatus} />
    {isPending ? <SkeletonList /> : isError ? <ErrorState onRetry={() => void refetch()} /> : data.length === 0 ? <EmptyState icon="clipboard-text-outline" title="Sin contrataciones" body="No hay resultados para este estado." /> : <View style={{ gap: space.sm }}>{data.map((b) => <Card key={b.id} label={b.code} onPress={() => router.push({ pathname: '/booking/[id]', params: { id: b.id } })}><View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Badge {...bookingStatus[b.status]} /><Text variant="caption">{b.code} · {longDate(b.created_at)}</Text></View><Text variant="strong">{b.service_name}</Text><View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text variant="caption">{b.client_name} con {b.professional_name}</Text><Text variant="label">{money(b.total)}</Text></View></Card>)}</View>}</Screen>;
}
