import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { View } from 'react-native';
import type { z } from 'zod';
import { useClientProfile, useUpdateAccount } from '@/api/account';
import { CommunePicker } from '@/components/pickers';
import { Button, goBack, Input, Screen } from '@/components/ui';
import { accountSchema, normalizePhone } from '@/lib/validation';
import { useUser } from '@/store/session';
import { space } from '@/theme';

export default function Account() {
  const u = useUser();
  const profile = useClientProfile().data;
  const [region, setRegion] = useState<number | null>(null);
  const update = useUpdateAccount(goBack);
  const { control, handleSubmit, setValue, formState } = useForm<z.input<typeof accountSchema>>({ resolver: zodResolver(accountSchema), defaultValues: { first_name: u.first_name, last_name: u.last_name, phone: u.phone ?? '', commune_id: u.commune_id ?? undefined, default_address: '' } });
  useEffect(() => { if (profile?.default_address) setValue('default_address', profile.default_address); }, [profile, setValue]);
  const commune = useWatch({ control, name: 'commune_id' });
  const submit = handleSubmit((v) => update.mutate({ ...v, phone: normalizePhone(v.phone)! }));
  const field = (name: 'first_name' | 'last_name' | 'phone' | 'default_address', label: string, extra: object = {}) => <Controller control={control} name={name} render={({ field: f, fieldState }) => <Input label={label} value={f.value} onChangeText={f.onChange} onBlur={f.onBlur} error={fieldState.error?.message} {...extra} />} />;
  return <Screen back title="Datos de la cuenta" footer={<Button title="Guardar cambios" loading={update.isPending} onPress={() => void submit()} />}><View style={{ gap: space.lg }}>
    {field('first_name', 'Nombre')}{field('last_name', 'Apellido')}<Input label="Correo electrónico" value={u.email} editable={false} />{field('phone', 'Teléfono celular', { keyboardType: 'phone-pad', hint: u.phone_verified_at ? 'Si lo cambias, deberás verificarlo otra vez' : undefined })}
    <CommunePicker region={region} commune={commune} onRegion={setRegion} onCommune={(c) => setValue('commune_id', c as number)} errors={{ commune: formState.errors.commune_id?.message }} />{u.role === 'client' ? field('default_address', 'Dirección habitual (opcional)', { hint: 'La usaremos para completar tus solicitudes' }) : null}</View></Screen>;
}
