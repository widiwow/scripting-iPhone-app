import { router, type Href } from 'expo-router';
import { View } from 'react-native';
import { useNotifications, useReadNotifications } from '@/api/inbox';
import { Button, Card, EmptyState, ErrorState, Icon, Screen, SkeletonList, Text, type IconName } from '@/components/ui';
import { relative } from '@/lib/format';
import { space, useTheme } from '@/theme';

const icons: Record<string, IconName> = { message: 'message-outline', new_request: 'inbox-outline', quotation_received: 'file-document-outline', quotation_accepted: 'handshake-outline', payment_confirmed: 'credit-card-check-outline', payout_released: 'cash-check', refund_completed: 'cash-refund', dispute_opened: 'alert-circle-outline', dispute_resolved: 'gavel', review: 'star-outline', review_pending: 'star-outline', identity_reviewed: 'shield-account-outline', certification_reviewed: 'certificate-outline', job_reminder: 'calendar-alert' };
export default function Notifications() {
  const { colors } = useTheme();
  const { data, isPending, isError, refetch } = useNotifications();
  const read = useReadNotifications();
  return <Screen back title="Notificaciones" onRefresh={refetch} right={data?.some((n) => !n.read_at) ? <Button small variant="ghost" title="Marcar leídas" onPress={() => read.mutate(null)} /> : undefined}>
    {isPending ? <SkeletonList /> : isError ? <ErrorState onRetry={() => void refetch()} /> : data.length === 0 ? <EmptyState icon="bell-outline" title="Estás al día" body="Te avisaremos cuando haya novedades." /> : <View style={{ gap: space.sm }}>{data.map((n) => <Card key={n.id} label={n.title} onPress={() => { if (!n.read_at) read.mutate(n.id); if (n.link) router.push(n.link as Href); }} style={{ flexDirection: 'row', gap: space.md, borderColor: n.read_at ? colors.border : colors.secondary }}>
      <Icon name={icons[n.type] ?? 'bell-outline'} color={n.read_at ? 'placeholder' : 'secondary'} /><View style={{ flex: 1 }}><Text variant={n.read_at ? 'body' : 'strong'}>{n.title}</Text><Text variant="caption" numberOfLines={2}>{n.body}</Text><Text variant="caption" color="placeholder">{relative(n.created_at)}</Text></View></Card>)}</View>}</Screen>;
}
