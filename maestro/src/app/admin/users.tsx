import { useState } from 'react';
import { View } from 'react-native';
import { useAdminUsers, useSetUserStatus } from '@/api/admin';
import { ask, Badge, Button, Card, Chip, EmptyState, ErrorState, Input, Screen, SkeletonList, Text } from '@/components/ui';
import { longDate } from '@/lib/format';
import type { Enums } from '@/types/database';
import { space } from '@/theme';

const roles: Record<Enums<'user_role'>, string> = { client: 'Clientes', professional: 'Profesionales', admin: 'Administradores' };
const one: Record<Enums<'user_role'>, string> = { client: 'Cliente', professional: 'Profesional', admin: 'Administración' };
const state = { active: ['Activa', 'success'], suspended: ['Suspendida', 'danger'], deleted: ['Eliminada', 'neutral'] } as const;
export default function Users() {
  const [q, setQ] = useState('');
  const [role, setRole] = useState<Enums<'user_role'> | null>(null);
  const { data, isPending, isError, refetch } = useAdminUsers(q, role);
  const set = useSetUserStatus();
  const change = async (id: string, status: 'active' | 'suspended') => { const reason = await ask({ title: status === 'active' ? 'Reactivar cuenta' : 'Suspender cuenta', input: { label: 'Motivo', required: true }, confirm: 'Confirmar', danger: status === 'suspended' }); if (reason) set.mutate({ id, status, reason }); };
  return <Screen wide back title="Usuarios" onRefresh={refetch}><Input placeholder="Buscar por nombre o correo" value={q} onChangeText={setQ} autoCapitalize="none" /><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}><Chip label="Todos" selected={!role} onPress={() => setRole(null)} />{(Object.keys(roles) as Enums<'user_role'>[]).map((r) => <Chip key={r} label={roles[r]} selected={role === r} onPress={() => setRole(r)} />)}</View>
    {isPending ? <SkeletonList /> : isError ? <ErrorState onRetry={() => void refetch()} /> : data.length === 0 ? <EmptyState icon="account-search-outline" title="Sin resultados" body="Prueba con otra búsqueda." /> : <View style={{ gap: space.sm }}>{data.map((u) => { const p = u.professional_profiles; return <Card key={u.id}><View style={{ flexDirection: 'row', gap: space.md, alignItems: 'center' }}><View style={{ flex: 1 }}><Text variant="strong">{u.first_name} {u.last_name}</Text><Text variant="caption" selectable>{u.email}</Text><Text variant="caption">Desde el {longDate(u.created_at)}{p ? ` · nivel ${p.verification_level} · ${p.completed_jobs} trabajos · ${p.is_published ? 'publicado' : 'sin publicar'}` : ''}</Text></View>
      {u.role !== 'admin' && u.status !== 'deleted' ? <Button small variant={u.status === 'active' ? 'danger' : 'secondary'} title={u.status === 'active' ? 'Suspender' : 'Reactivar'} onPress={() => void change(u.id, u.status === 'active' ? 'suspended' : 'active')} /> : null}</View><View style={{ flexDirection: 'row', gap: 6 }}><Badge label={one[u.role]} /><Badge label={state[u.status][0]} tone={state[u.status][1]} />{u.is_demo ? <Badge label="Demo" tone="warning" /> : null}</View></Card>; })}</View>}</Screen>;
}
