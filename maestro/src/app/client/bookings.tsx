import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { useBookings, useRequests } from '@/api/work';
import { BookingCard } from '@/components/cards';
import { RequestCard } from '@/components/RequestCard';
import { Button, Chip, EmptyState, ErrorState, Screen, Section, SkeletonList } from '@/components/ui';
import { isClosed, isReviewable } from '@/lib/domain';
import { toDay } from '@/lib/format';
import { space } from '@/theme';

type Tab = 'active' | 'requests' | 'history';
export default function ClientBookings() {
  const params = useLocalSearchParams<{ tab?: Tab }>();
  const [tab, setTab] = useState<Tab>(params.tab ?? 'active');
  const [seen, setSeen] = useState(params.tab);
  if (params.tab !== seen) { setSeen(params.tab); if (params.tab) setTab(params.tab); }
  const bookings = useBookings();
  const requests = useRequests();
  const q = tab === 'requests' ? requests : bookings;
  const all = bookings.data ?? [];
  const active = all.filter((b) => !isClosed(b.status));
  const today = toDay(new Date());
  const upcoming = active.filter((b) => ['scheduled', 'en_route'].includes(b.status) && b.scheduled_date >= today).sort((a, b) => a.scheduled_date.localeCompare(b.scheduled_date));
  const toReview = all.filter((b) => isReviewable(b.status) && !b.reviews);
  const disputed = active.filter((b) => b.status === 'disputed');
  const rest = active.filter((b) => !upcoming.includes(b) && !disputed.includes(b));
  const group = (title: string, rows: typeof all) => rows.length ? <Section title={title}>{rows.map((b) => <BookingCard key={b.id} b={b} as="client" />)}</Section> : null;
  return (
    <Screen title="Contrataciones" onRefresh={() => Promise.all([bookings.refetch(), requests.refetch()])}>
      <View style={{ flexDirection: 'row', gap: space.sm }}><Chip label="Activas" selected={tab === 'active'} onPress={() => setTab('active')} /><Chip label="Solicitudes" selected={tab === 'requests'} onPress={() => setTab('requests')} /><Chip label="Historial" selected={tab === 'history'} onPress={() => setTab('history')} /></View>
      {q.isPending ? <SkeletonList /> : q.isError ? <ErrorState onRetry={() => void q.refetch()} /> : tab === 'requests' ? <View style={{ gap: space.md }}><Button testID="new-request" icon="plus" variant="secondary" title="Nueva solicitud" onPress={() => router.push('/request/new')} />
        {requests.data!.length ? requests.data!.map((r) => <RequestCard key={r.id} r={r} as="client" />) : <EmptyState icon="file-document-outline" title="Sin solicitudes" body="Describe lo que necesitas y recibe presupuestos de profesionales cercanos." />}</View>
        : tab === 'active' ? active.length + toReview.length === 0 ? <EmptyState icon="clipboard-text-outline" title="No tienes contrataciones activas" body="Cuando aceptes un presupuesto, podrás seguir el trabajo aquí." action="Buscar profesionales" onAction={() => router.navigate('/client/search')} />
          : <>{group('Disputas abiertas', disputed)}{group('Próximas visitas', upcoming)}{group('En curso', rest)}{group('Reseñas pendientes', toReview.slice(0, 5))}</>
          : all.some((b) => isClosed(b.status)) ? <View style={{ gap: space.md }}>{all.filter((b) => isClosed(b.status)).map((b) => <BookingCard key={b.id} b={b} as="client" />)}</View> : <EmptyState icon="history" title="Sin historial" body="Aquí verás tus trabajos finalizados." />}
    </Screen>
  );
}
