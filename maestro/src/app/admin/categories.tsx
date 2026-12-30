import { useState } from 'react';
import { View } from 'react-native';
import { useSaveCategory } from '@/api/admin';
import { useCatalog, type Category } from '@/api/catalog';
import { CategoryIcon } from '@/components/cards';
import { Badge, Button, Card, Input, Screen, Sheet, SkeletonList, Text, Toggle } from '@/components/ui';
import { space } from '@/theme';

export default function Categories() {
  const { data } = useCatalog();
  const save = useSaveCategory();
  const [e, setE] = useState<{ id: number; name: string; description: string; requirements: string; active: boolean } | null>(null);
  const edit = (c: Category) => setE({ id: c.id, name: c.name, description: c.description, requirements: c.special_requirements ?? '', active: c.is_active });
  return <Screen wide back title="Categorías">{!data ? <SkeletonList /> : <View style={{ gap: space.sm }}>{data.map((c) => <Card key={c.id} label={`Editar ${c.name}`} onPress={() => edit(c)} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}><CategoryIcon name={c.icon} /><View style={{ flex: 1 }}><Text variant="strong">{c.name}</Text><Text variant="caption">{c.services.length} servicios · {c.description}</Text></View>{c.is_active ? null : <Badge label="Inactiva" />}</Card>)}</View>}
    <Sheet visible={!!e} onClose={() => setE(null)} title="Editar categoría">{e ? <View style={{ padding: space.lg, gap: space.lg }}><Input label="Nombre" value={e.name} onChangeText={(name) => setE({ ...e, name })} /><Input label="Descripción" value={e.description} onChangeText={(description) => setE({ ...e, description })} /><Input label="Requisitos especiales" multiline value={e.requirements} onChangeText={(requirements) => setE({ ...e, requirements })} /><Toggle label="Visible para los clientes" value={e.active} onChange={(active) => setE({ ...e, active })} /><Button title="Guardar" loading={save.isPending} disabled={e.name.trim().length < 3} onPress={() => save.mutate(e, { onSuccess: () => setE(null) })} /></View> : null}</Sheet></Screen>;
}
