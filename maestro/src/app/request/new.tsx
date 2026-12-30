import { zodResolver } from '@hookform/resolvers/zod';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { View } from 'react-native';
import type { z } from 'zod';
import { useClientProfile } from '@/api/account';
import { useCatalog, useCommune } from '@/api/catalog';
import { useProfessional } from '@/api/professionals';
import { useCreateRequest } from '@/api/work';
import { CommunePicker, PhotoPicker } from '@/components/pickers';
import { Avatar, Button, Card, Chip, DateField, Input, Notice, Screen, Select, Text } from '@/components/ui';
import { urgency } from '@/lib/domain';
import { errorMessage } from '@/lib/errors';
import { money } from '@/lib/format';
import { publicUrl, uploadAll, type LocalFile } from '@/lib/upload';
import { requestSchema } from '@/lib/validation';
import { useUser } from '@/store/session';
import { toast } from '@/store/toast';
import { space } from '@/theme';

type Form = z.input<typeof requestSchema>;
export default function NewRequest() {
  const params = useLocalSearchParams<{ professional?: string; service?: string; category?: string }>();
  const user = useUser();
  const commune = useCommune();
  const { data: catalog } = useCatalog();
  const pro = useProfessional(params.professional ?? '').data?.profile;
  const saved = useClientProfile().data?.default_address;
  const [photos, setPhotos] = useState<LocalFile[]>([]);
  const [region, setRegion] = useState<number | null>(null);
  const [uploading, setUploading] = useState(false);
  const create = useCreateRequest((id) => router.replace({ pathname: '/request/[id]', params: { id } }));
  const offered = pro ? new Set(pro.professional_services.map((s) => s.services.id)) : null;
  const categories = (catalog ?? []).map((c) => ({ ...c, services: c.services.filter((s) => !offered || offered.has(s.id)) })).filter((c) => c.is_active && c.services.length > 0);
  const { control, handleSubmit, setValue, getValues, formState } = useForm<Form>({ resolver: zodResolver(requestSchema), defaultValues: { description: '', address: '', desired_date: null, urgency: 'flexible',
    category_id: params.category ? Number(params.category) : undefined, service_id: params.service ? Number(params.service) : undefined, commune_id: commune?.id } });
  useEffect(() => { if (saved && !getValues('address')) setValue('address', saved); }, [saved, getValues, setValue]);
  useEffect(() => { if (commune && !getValues('commune_id')) setValue('commune_id', commune.id); }, [commune, getValues, setValue]);
  const only = categories.length === 1 ? categories[0]!.id : undefined;
  useEffect(() => { if (only && !getValues('category_id')) setValue('category_id', only); }, [only, getValues, setValue]);
  const [cat, svc, com, urg] = [useWatch({ control, name: 'category_id' }), useWatch({ control, name: 'service_id' }), useWatch({ control, name: 'commune_id' }), useWatch({ control, name: 'urgency' })];
  const category = categories.find((c) => c.id === cat);
  const service = category?.services.find((s) => s.id === svc);
  const e = formState.errors;
  const submit = handleSubmit(async (v) => {
    setUploading(true);
    try {
      const paths = await uploadAll('requests', user.id, photos);
      create.mutate({ p_service: v.service_id, p_description: v.description, p_commune: v.commune_id, p_address: v.address, p_desired_date: v.desired_date ?? undefined, p_urgency: v.urgency, p_professional: params.professional, p_photos: paths });
    } catch (x) { toast(errorMessage(x), 'danger'); } finally { setUploading(false); }
  });
  return (
    <Screen back title="Solicitar presupuesto" footer={<Button testID="submit" title={pro ? `Enviar a ${pro.display_name.split(' ')[0]}` : 'Enviar solicitud'} loading={uploading || create.isPending} onPress={() => void submit()} />}>
      {pro ? <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}><Avatar name={pro.display_name} uri={publicUrl('avatars', pro.avatar_path)} /><View style={{ flex: 1 }}><Text variant="strong">{pro.display_name}</Text><Text variant="caption">Solicitud directa</Text></View></Card>
        : <Notice icon="account-group-outline">Enviaremos tu solicitud a profesionales que atienden en tu comuna para que compares sus presupuestos.</Notice>}
      <View style={{ gap: space.lg }}>
        <Select label="Categoría" value={cat} options={categories.map((c) => ({ value: c.id, label: c.name, hint: c.description }))} error={e.category_id?.message} onChange={(v) => { setValue('category_id', v as number, { shouldValidate: formState.isSubmitted }); setValue('service_id', undefined as unknown as number); }} />
        <Select label="Tipo de trabajo" value={svc} options={(category?.services ?? []).map((s) => ({ value: s.id, label: s.name, hint: s.subcategory }))} placeholder={category ? 'Seleccionar' : 'Elige primero la categoría'} error={e.service_id?.message} onChange={(v) => setValue('service_id', v as number, { shouldValidate: formState.isSubmitted })} />
        {service ? <Text variant="caption">Precio de referencia: {money(service.ref_price_min)} a {money(service.ref_price_max)}</Text> : null}
        {service?.regulated ? <Notice tone="success" icon="shield-check-outline">Trabajo regulado: solo lo recibirán profesionales con licencia SEC vigente revisada por MAESTRO.</Notice> : category?.special_requirements ? <Notice>{category.special_requirements}</Notice> : null}
        <Controller control={control} name="description" render={({ field, fieldState }) => <Input testID="description" label="¿Qué necesitas?" multiline maxLength={2000} value={field.value} onChangeText={field.onChange} onBlur={field.onBlur} error={fieldState.error?.message} placeholder="Describe el problema, desde cuándo ocurre y cualquier detalle útil" />} />
        <PhotoPicker files={photos} onChange={setPhotos} />
        <CommunePicker region={region} commune={com} onRegion={setRegion} onCommune={(v) => setValue('commune_id', v as number, { shouldValidate: formState.isSubmitted && v !== null })} errors={{ commune: e.commune_id?.message }} />
        <Controller control={control} name="address" render={({ field, fieldState }) => <Input testID="address" label="Dirección" value={field.value} onChangeText={field.onChange} onBlur={field.onBlur} error={fieldState.error?.message} hint="Solo la verá el profesional contratado, cuando el pago esté confirmado" autoComplete="street-address" />} />
        <View style={{ gap: space.sm }}><Text variant="label">Urgencia</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>{(Object.keys(urgency) as (keyof typeof urgency)[]).map((u) => <Chip key={u} label={urgency[u]} selected={urg === u} onPress={() => setValue('urgency', u)} />)}</View></View>
        <Controller control={control} name="desired_date" render={({ field }) => <DateField label="Fecha deseada (opcional)" value={field.value} onChange={field.onChange} clearable />} />
      </View>
    </Screen>
  );
}
