import { router } from 'expo-router';
import { View } from 'react-native';
import type { RequestRow } from '@/api/work';
import { requestStatus, urgency } from '@/lib/domain';
import { plural, relative } from '@/lib/format';
import { useUser } from '@/store/session';
import { space } from '@/theme';
import { Badge, Card, Text } from './ui';

export function RequestCard({ r, as }: { r: RequestRow; as: 'client' | 'professional' }) {
  const me = useUser().id;
  const live = r.quotations.filter((q) => ['sent', 'changes_requested', 'accepted'].includes(q.status));
  const mine = r.request_recipients.find((x) => x.professional_id === me);
  const s = as === 'client' ? requestStatus[r.status]
    : r.status === 'accepted' ? (live.some((q) => q.status === 'accepted') ? { label: 'Contratada', tone: 'success' as const } : { label: 'Cerrada', tone: 'neutral' as const })
      : mine?.status === 'declined' ? { label: 'Rechazada', tone: 'neutral' as const } : live.some((q) => q.status === 'changes_requested') ? { label: 'Piden cambios', tone: 'warning' as const }
        : live.length ? { label: 'Presupuesto enviado', tone: 'success' as const } : r.status === 'cancelled' || r.status === 'expired' ? requestStatus[r.status] : { label: 'Nueva', tone: 'info' as const };
  return <Card testID="request-card" label={`${r.services.name}, ${s.label}`} onPress={() => router.push({ pathname: '/request/[id]', params: { id: r.id } })}>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Badge label={s.label} tone={s.tone} /><Text variant="caption">{relative(r.created_at)}</Text></View>
    <Text variant="strong">{r.services.name}</Text><Text color="textMuted" numberOfLines={2}>{r.description}</Text>
    <View style={{ flexDirection: 'row', gap: space.md, flexWrap: 'wrap' }}><Text variant="caption">{as === 'professional' ? `${r.client_name} · ` : ''}{r.communes.name}</Text><Text variant="caption">{urgency[r.urgency]}</Text>{as === 'client' && r.status !== 'accepted' ? <Text variant="label" color="secondary">{plural(live.length, 'presupuesto')}</Text> : null}</View></Card>;
}
