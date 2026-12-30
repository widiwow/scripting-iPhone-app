import { View } from 'react-native';
import { useAdminReviews, useModerateReview } from '@/api/admin';
import { ask, Badge, Button, Card, EmptyState, ErrorState, Rating, Screen, SkeletonList, Text } from '@/components/ui';
import { longDate, plural } from '@/lib/format';
import { space } from '@/theme';

export default function AdminReviews() {
  const { data, isPending, isError, refetch } = useAdminReviews();
  const moderate = useModerateReview();
  const act = async (id: string, visibility: 'published' | 'hidden') => { const reason = await ask({ title: visibility === 'hidden' ? 'Ocultar reseña' : 'Mantener publicada', input: { label: 'Motivo', required: true }, confirm: 'Confirmar', danger: visibility === 'hidden' }); if (reason) moderate.mutate({ id, visibility, reason }); };
  return <Screen wide back title="Reseñas" onRefresh={refetch}>{isPending ? <SkeletonList /> : isError ? <ErrorState onRetry={() => void refetch()} /> : data.length === 0 ? <EmptyState icon="star-outline" title="Sin reseñas" body="Aparecerán cuando los clientes evalúen." /> : <View style={{ gap: space.sm }}>{data.map((r) => { const open = r.review_reports.filter((x) => !x.resolved_at); return <Card key={r.id}><View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Rating value={r.overall} /><Text variant="caption">{longDate(r.created_at)}</Text></View><Text variant="strong">{r.client_name} sobre {r.professional_profiles.display_name}</Text>{r.comment ? <Text>{r.comment}</Text> : null}
    {open.length ? <Badge label={plural(open.length, 'denuncia abierta', 'denuncias abiertas')} tone="danger" /> : null}{open.map((x, i) => <Text key={i} variant="caption">“{x.reason}”</Text>)}{r.visibility === 'hidden' ? <Badge label="Oculta" /> : null}
    <View style={{ flexDirection: 'row', gap: space.sm }}>{r.visibility === 'published' ? <Button small variant="danger" title="Ocultar" onPress={() => void act(r.id, 'hidden')} /> : <Button small variant="secondary" title="Volver a publicar" onPress={() => void act(r.id, 'published')} />}{r.visibility === 'published' && open.length ? <Button small variant="secondary" title="Descartar denuncia" onPress={() => void act(r.id, 'published')} /> : null}</View></Card>; })}</View>}</Screen>;
}
