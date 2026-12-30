import { View } from 'react-native';
import { useMyProfile, useSaveAvailability } from '@/api/professional-account';
import { Card, ErrorState, Notice, Screen, Select, SkeletonList, Toggle } from '@/components/ui';
import { WEEKDAYS } from '@/lib/format';
import { space } from '@/theme';

const HOURS = Array.from({ length: 35 }, (_, i) => { const m = 6 * 60 + i * 30; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; });
export default function Availability() {
  const { data, isError, refetch } = useMyProfile();
  const save = useSaveAvailability();
  if (isError) return <Screen back title="Disponibilidad"><ErrorState onRetry={() => void refetch()} /></Screen>;
  if (!data) return <Screen back title="Disponibilidad"><SkeletonList /></Screen>;
  return <Screen back title="Disponibilidad"><Notice icon="calendar-clock-outline">Los clientes pueden filtrar por día. Los cambios se guardan al instante.</Notice><View style={{ gap: space.sm }}>{WEEKDAYS.map((d, i) => {
    const weekday = i + 1; const a = data.availability.find((x) => x.weekday === weekday); const start = a?.start_time.slice(0, 5); const end = a?.end_time.slice(0, 5);
    return <Card key={d}><Toggle label={d} value={!!a} onChange={(on) => save.mutate({ weekday, start: on ? '09:00' : null, end: '18:00' })} />{a ? <View style={{ flexDirection: 'row', gap: space.md }}><View style={{ flex: 1 }}><Select label="Desde" value={start} options={HOURS.filter((h) => h < end!).map((h) => ({ value: h, label: h }))} onChange={(h) => { if (h) save.mutate({ weekday, start: h, end: end! }); }} /></View><View style={{ flex: 1 }}><Select label="Hasta" value={end} options={HOURS.filter((h) => h > start!).map((h) => ({ value: h, label: h }))} onChange={(h) => { if (h) save.mutate({ weekday, start: start!, end: h }); }} /></View></View> : null}</Card>; })}</View></Screen>;
}
