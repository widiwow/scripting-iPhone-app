import { router, type Href } from 'expo-router';
import { View } from 'react-native';
import { signOut } from '@/api/account';
import { useAdminStats } from '@/api/admin';
import { useNotifications } from '@/api/inbox';
import { BarChart, Button, Card, ErrorState, IconButton, Row, Screen, Section, SkeletonList, Stat, Text, type IconName } from '@/components/ui';
import { compactMoney, monthLabel, money } from '@/lib/format';
import { space } from '@/theme';

export default function AdminHome() {
  const { data: s, isPending, isError, refetch } = useAdminStats();
  const unread = useNotifications().data?.filter((n) => !n.read_at).length ?? 0;
  const go = (to: Href) => () => router.push(to);
  const links: [IconName, string, Href, number?][] = [['shield-check-outline', 'Verificaciones', '/admin/verifications', s?.verifications_pending], ['scale-balance', 'Disputas', '/admin/disputes', s?.disputes_open], ['cash-multiple', 'Pagos y liquidaciones', '/admin/payments', s?.settlements_attention], ['star-outline', 'Reseñas', '/admin/reviews', s?.reports_open],
    ['account-group-outline', 'Usuarios y profesionales', '/admin/users'], ['clipboard-text-outline', 'Contrataciones', '/admin/bookings'], ['shape-outline', 'Categorías', '/admin/categories'], ['cog-outline', 'Configuración y comisiones', '/admin/config'], ['history', 'Auditoría', '/admin/audit']];
  return (
    <Screen wide onRefresh={refetch}><View style={{ flexDirection: 'row' }}><View style={{ flex: 1 }}><Text variant="display">Administración</Text><Text color="textMuted">Todas las acciones quedan auditadas.</Text></View><IconButton name="bell-outline" label="Notificaciones" badge={unread} onPress={go('/notifications')} /></View>
      {isPending ? <SkeletonList /> : isError ? <ErrorState onRetry={() => void refetch()} /> : <>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}><Stat label="Usuarios registrados" value={s.users} onPress={go('/admin/users')} /><Stat label="Profesionales activos" value={s.professionals_active} /><Stat label="Profesionales verificados" value={s.professionals_verified} /><Stat label="Contrataciones" value={s.bookings} onPress={go('/admin/bookings')} /><Stat label="Volumen neto" value={compactMoney(s.volume)} onPress={go('/admin/payments')} /><Stat label="Comisiones" value={compactMoney(s.commissions)} /><Stat label="Disputas abiertas" value={s.disputes_open} tone={s.disputes_open ? 'danger' : undefined} onPress={go('/admin/disputes')} /><Stat label="Tasa de finalización" value={s.completion_rate == null ? 'Sin datos' : `${s.completion_rate} %`} /></View>
        <Card><BarChart title="Volumen de pagos" format={money} data={s.series.map((m) => ({ label: monthLabel(m.month), value: m.volume }))} /></Card></>}
      <Section title="Gestión"><Card style={{ gap: 0 }}>{links.map(([icon, title, to, n]) => <Row key={title} icon={icon} title={title} subtitle={n ? `${n} por atender` : null} onPress={go(to)} />)}</Card></Section>
      <View style={{ gap: space.sm }}><Button variant="ghost" title="Mi cuenta y apariencia" onPress={go('/settings')} /><Button testID="sign-out" variant="secondary" icon="logout" title="Cerrar sesión" onPress={() => void signOut()} /></View></Screen>
  );
}
