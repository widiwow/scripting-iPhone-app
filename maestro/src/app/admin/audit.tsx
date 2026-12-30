import { View } from 'react-native';
import { useAudit } from '@/api/admin';
import { Card, EmptyState, ErrorState, Screen, SkeletonList, Text } from '@/components/ui';
import { longDate, time } from '@/lib/format';
import { space } from '@/theme';
export default function Audit() {
  const { data, isPending, isError, refetch } = useAudit();
  return <Screen wide back title="Auditoría" onRefresh={refetch}>{isPending ? <SkeletonList /> : isError ? <ErrorState onRetry={() => void refetch()} /> : data.length === 0 ? <EmptyState icon="history" title="Sin registros" body="Las acciones administrativas aparecerán aquí y no se pueden modificar." /> : <View style={{ gap: space.sm }}>{data.map((l) => <Card key={l.id}><Text variant="strong">{l.action}</Text><Text variant="caption">{l.users.first_name} {l.users.last_name} · {longDate(l.created_at)}, {time(l.created_at)}</Text><Text variant="caption" selectable>{l.entity} {l.entity_id}</Text><Text variant="caption" selectable>{JSON.stringify(l.details)}</Text></Card>)}</View>}</Screen>;
}
