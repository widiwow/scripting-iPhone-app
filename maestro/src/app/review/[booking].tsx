import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { useBooking, useCreateReview } from '@/api/work';
import { Button, Card, EmptyState, goBack, Input, Screen, SkeletonList, Stars, Text } from '@/components/ui';
import { isReviewable } from '@/lib/domain';
import { space } from '@/theme';

const criteria = [['quality', 'Calidad del trabajo'], ['punctuality', 'Puntualidad'], ['communication', 'Comunicación'], ['value', 'Relación precio/calidad']] as const;
export default function Review() {
  const { booking } = useLocalSearchParams<{ booking: string }>();
  const { data: b, isPending } = useBooking(booking);
  const [v, setV] = useState({ quality: 0, punctuality: 0, communication: 0, value: 0 });
  const [comment, setComment] = useState('');
  const create = useCreateReview(goBack);
  if (isPending) return <Screen back title="Evaluar"><SkeletonList /></Screen>;
  if (!b || b.reviews || !isReviewable(b.status)) return <Screen back title="Evaluar"><EmptyState icon="star-check-outline" title="Nada por evaluar" body={b?.reviews ? 'Ya evaluaste este trabajo. ¡Gracias!' : 'Podrás evaluar cuando el trabajo esté finalizado.'} action="Volver" onAction={goBack} /></Screen>;
  return (
    <Screen back title="Evaluar" footer={<Button testID="submit" title="Publicar reseña" disabled={Object.values(v).includes(0)} loading={create.isPending} onPress={() => create.mutate({ p_booking: b.id, p_quality: v.quality, p_punctuality: v.punctuality, p_communication: v.communication, p_value: v.value, p_comment: comment.trim() })} />}>
      <View style={{ gap: 2 }}><Text variant="title">¿Cómo estuvo el trabajo de {b.professional_name}?</Text><Text color="textMuted">{b.service_name}</Text></View>
      <Card style={{ gap: space.md }}>{criteria.map(([k, l]) => <View key={k} style={{ gap: 2 }}><Text variant="label">{l}</Text><Stars label={l} value={v[k]} onChange={(n) => setV({ ...v, [k]: n })} /></View>)}</Card>
      <Input label="Comentario (opcional)" multiline maxLength={1500} value={comment} onChangeText={setComment} hint="Se publicará con tu nombre y la inicial de tu apellido" />
    </Screen>
  );
}
