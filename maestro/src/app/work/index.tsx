import { router } from 'expo-router';
import { View } from 'react-native';
import { queryClient } from '@/api/client';
import { useNotifications } from '@/api/inbox';
import { useDashboard, useMyProfile, useVerification } from '@/api/professional-account';
import { useBookings } from '@/api/work';
import { BookingCard } from '@/components/cards';
import { BarChart, Card, EmptyState, ErrorState, Icon, IconButton, Row, Screen, Section, SkeletonList, Stat, Text } from '@/components/ui';
import { isClosed, verificationLevels } from '@/lib/domain';
import { money, monthLabel, toDay } from '@/lib/format';
import { useUser } from '@/store/session';
import { space } from '@/theme';

export default function ProfessionalHome() {
  const u = useUser();
  const dash = useDashboard();
  const profile = useMyProfile().data;
  const verification = useVerification().data;
  const bookings = useBookings();
  const unread = useNotifications().data?.filter((n) => !n.read_at).length ?? 0;
  const today = toDay(new Date());
  const next = (bookings.data ?? []).filter((b) => !isClosed(b.status) && b.status !== 'payment_pending').sort((a, b) => a.scheduled_date.localeCompare(b.scheduled_date)).filter((b) => b.scheduled_date >= today || b.status !== 'scheduled').slice(0, 3);
  const steps = profile ? [
    { done: !!profile.bio && !!profile.headline, title: 'Completa tu descripción', to: '/pro/profile' }, { done: profile.professional_services.length > 0, title: 'Agrega servicios y precios', to: '/pro/services' },
    { done: profile.availability.length > 0, title: 'Define tu disponibilidad', to: '/pro/availability' }, { done: profile.identity_verified || !!verification?.identity, title: 'Verifica tu identidad', to: '/pro/verification' }, { done: profile.is_published, title: 'Publica tu perfil', to: '/pro/profile' },
  ] as const : [];
  const todo = steps.filter((s) => !s.done);
  const d = dash.data;
  return (
    <Screen onRefresh={() => queryClient.invalidateQueries()}>
      <View style={{ flexDirection: 'row' }}><View style={{ flex: 1 }}><Text variant="display">Hola, {u.first_name}</Text>{profile ? <Text color="textMuted">Nivel {profile.verification_level}: {verificationLevels[profile.verification_level]?.toLowerCase()}</Text> : null}</View><IconButton name="bell-outline" label="Notificaciones" badge={unread} onPress={() => router.push('/notifications')} /></View>
      {todo.length > 0 ? <Section title={`Prepara tu perfil (${steps.length - todo.length} de ${steps.length})`}><Card style={{ gap: 0 }}>{steps.map((s) => <Row key={s.title} icon={s.done ? 'check-circle' : 'circle-outline'} title={s.title} onPress={() => router.push(s.to)} />)}</Card></Section> : null}
      {dash.isPending ? <SkeletonList count={2} /> : dash.isError ? <ErrorState onRetry={() => void dash.refetch()} /> : d ? <>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}><Stat label="Ingresos del mes" value={money(d.income_month)} onPress={() => router.push('/payments')} /><Stat label="Por recibir" value={money(d.income_pending)} onPress={() => router.push('/payments')} /><Stat label="Solicitudes por responder" value={d.new_requests} tone={d.new_requests ? 'warning' : undefined} onPress={() => router.navigate('/work/requests')} /><Stat label="Trabajos pendientes" value={d.active_jobs} onPress={() => router.navigate('/work/jobs')} /><Stat label="Completados" value={d.completed_jobs} onPress={() => router.navigate('/work/jobs')} /><Stat label="Calificación" value={profile?.rating_count ? `${Number(profile.rating_avg).toFixed(1).replace('.', ',')} ★` : 'Sin reseñas'} onPress={() => router.push({ pathname: '/professional/[id]', params: { id: u.id } })} /></View>
        <Card><BarChart title="Ingresos netos" format={money} data={d.series.map((s) => ({ label: monthLabel(s.month), value: s.net }))} /></Card></> : null}
      <Section title="Próximas contrataciones">{next.length ? next.map((b) => <BookingCard key={b.id} b={b} as="professional" />) : <Card><EmptyState icon="calendar-blank-outline" title="Sin visitas próximas" body="Responde solicitudes pronto para conseguir más trabajos." /></Card>}</Section>
      {profile && !profile.is_published ? null : <Card label="Consejo" style={{ flexDirection: 'row', gap: space.md }}><Icon name="lightbulb-on-outline" color="accent" /><Text variant="label" style={{ flex: 1 }}>Los presupuestos detallados por mano de obra y materiales son más fáciles de comparar.</Text></Card>}
    </Screen>
  );
}
