import { zodResolver } from '@hookform/resolvers/zod';
import { useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { View } from 'react-native';
import type { z } from 'zod';
import { useSettings } from '@/api/catalog';
import { useRequest, useSubmitQuotation } from '@/api/work';
import { Button, Card, DateField, EmptyState, goBack, Input, Line, MoneyInput, Notice, Screen, SkeletonList, Text } from '@/components/ui';
import { addDays, money, toDay } from '@/lib/format';
import { quotationSchema } from '@/lib/validation';
import { space } from '@/theme';

export default function QuoteForm() {
  const { request: id } = useLocalSearchParams<{ request: string }>();
  const { data: r, isPending } = useRequest(id);
  const { data: settings } = useSettings();
  const submit = useSubmitQuotation(goBack);
  const { control, handleSubmit, reset } = useForm<z.input<typeof quotationSchema>>({ resolver: zodResolver(quotationSchema), defaultValues: { description: '', labor: 0, materials: 0, extras: 0, estimated_date: '', hours: '', conditions: '', valid_until: toDay(addDays(10)) } });
  const amounts = useWatch({ control, name: ['labor', 'materials', 'extras'] });
  const total = amounts.reduce((sum, n) => sum + (n || 0), 0);
  const previous = r?.quotations.find((q) => q.status === 'sent' || q.status === 'changes_requested');
  useEffect(() => { if (previous) reset({ description: previous.description, labor: previous.labor, materials: previous.materials, extras: previous.extras, estimated_date: previous.estimated_date, hours: String(previous.estimated_hours).replace('.', ','), conditions: previous.conditions, valid_until: previous.valid_until }); }, [previous?.id, reset]); // eslint-disable-line react-hooks/exhaustive-deps
  if (isPending) return <Screen back title="Presupuesto"><SkeletonList /></Screen>;
  if (!r) return <Screen back title="Presupuesto"><EmptyState icon="file-remove-outline" title="Solicitud no disponible" body="No existe o no tienes acceso." /></Screen>;
  const fee = settings ? Math.min(total, Math.round(total * settings.commission_rate) + settings.commission_fixed) : 0;
  const send = handleSubmit((v) => submit.mutate({ p_request: id, p_description: v.description, p_labor: v.labor, p_materials: v.materials, p_extras: v.extras, p_date: v.estimated_date, p_hours: Number(v.hours.replace(',', '.')), p_conditions: v.conditions, p_valid_until: v.valid_until }));
  const cash = (name: 'labor' | 'materials' | 'extras', label: string) => <Controller control={control} name={name} render={({ field, fieldState }) => <MoneyInput testID={name} label={label} value={field.value} onChange={field.onChange} error={fieldState.error?.message} />} />;
  return (
    <Screen back title={previous ? 'Modificar presupuesto' : 'Nuevo presupuesto'} footer={<Button testID="submit" title={`Enviar por ${money(total)}`} loading={submit.isPending} onPress={() => void send()} />}>
      <Card><Text variant="strong">{r.services.name}</Text><Text color="textMuted">{r.description}</Text><Text variant="caption">Referencia: {money(r.services.ref_price_min)} a {money(r.services.ref_price_max)}</Text></Card>
      {previous?.client_note ? <Notice tone="warning" icon="pencil-outline">El cliente pide: {previous.client_note}</Notice> : null}
      <View style={{ gap: space.lg }}>
        <Controller control={control} name="description" render={({ field, fieldState }) => <Input testID="description" label="Trabajo a realizar" multiline value={field.value} onChangeText={field.onChange} onBlur={field.onBlur} error={fieldState.error?.message} placeholder="Qué incluye y qué no incluye" />} />
        {cash('labor', 'Mano de obra')}{cash('materials', 'Materiales')}{cash('extras', 'Costos adicionales (traslado, retiro de escombros)')}
        <Card><Line label="Total para el cliente" value={money(total)} /><Line label="Comisión MAESTRO estimada" value={`−${money(fee)}`} /><Line strong label="Recibirías" value={money(total - fee)} /></Card>
        <Controller control={control} name="estimated_date" render={({ field, fieldState }) => <DateField label="Fecha estimada" value={field.value || null} onChange={(v) => field.onChange(v ?? '')} error={fieldState.error?.message} />} />
        <Controller control={control} name="hours" render={({ field, fieldState }) => <Input testID="hours" label="Duración estimada (horas)" keyboardType="decimal-pad" value={field.value} onChangeText={field.onChange} error={fieldState.error?.message} />} />
        <Controller control={control} name="conditions" render={({ field }) => <Input label="Condiciones (opcional)" multiline maxLength={1000} value={field.value} onChangeText={field.onChange} placeholder="Garantía, requisitos previos, forma de trabajo" />} />
        <Controller control={control} name="valid_until" render={({ field, fieldState }) => <DateField label="Presupuesto válido hasta" value={field.value || null} onChange={(v) => field.onChange(v ?? '')} error={fieldState.error?.message} />} />
      </View>
    </Screen>
  );
}
