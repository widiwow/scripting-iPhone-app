import { useState } from 'react';
import { View } from 'react-native';
import { useRequests } from '@/api/work';
import { RequestCard } from '@/components/RequestCard';
import { Chip, EmptyState, ErrorState, Screen, SkeletonList } from '@/components/ui';
import { useUser } from '@/store/session';
import { space } from '@/theme';

export default function ProfessionalRequests() {
  const me = useUser().id;
  const [tab, setTab] = useState<'new' | 'sent' | 'closed'>('new');
  const { data, isPending, isError, refetch } = useRequests();
  const kind = (r: NonNullable<typeof data>[number]) => {
    const live = r.quotations.filter((q) => q.status === 'sent' || q.status === 'changes_requested');
    const declined = r.request_recipients.find((x) => x.professional_id === me)?.status === 'declined';
    if ((r.status !== 'sent' && r.status !== 'quoted') || declined) return 'closed';
    return live.length === 0 || live.some((q) => q.status === 'changes_requested') ? 'new' : 'sent';
  };
  const rows = data?.filter((r) => kind(r) === tab) ?? [];
  const count = (t: string) => data?.filter((r) => kind(r) === t).length ?? 0;
  return <Screen title="Solicitudes" onRefresh={refetch}><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}><Chip label={`Por responder (${count('new')})`} selected={tab === 'new'} onPress={() => setTab('new')} /><Chip label={`Enviadas (${count('sent')})`} selected={tab === 'sent'} onPress={() => setTab('sent')} /><Chip label="Cerradas" selected={tab === 'closed'} onPress={() => setTab('closed')} /></View>
    {isPending ? <SkeletonList /> : isError ? <ErrorState onRetry={() => void refetch()} /> : rows.length ? <View style={{ gap: space.md }}>{rows.map((r) => <RequestCard key={r.id} r={r} as="professional" />)}</View> : <EmptyState icon="inbox-outline" title={tab === 'new' ? 'Sin solicitudes por responder' : 'Nada por aquí'} body={tab === 'new' ? 'Te avisaremos cuando un cliente necesite tus servicios en tu zona.' : 'Las solicitudes aparecerán según su estado.'} />}</Screen>;
}
