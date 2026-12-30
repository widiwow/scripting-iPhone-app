import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { Pressable, View } from 'react-native';
import type { z } from 'zod';
import { CommunePicker } from '@/components/pickers';
import { Button, Card, Icon, Input, Screen, Text, type IconName } from '@/components/ui';
import { errorMessage } from '@/lib/errors';
import { LEGAL_VERSION } from '@/lib/legal';
import { supabase } from '@/lib/supabase';
import { normalizePhone, signUpSchema } from '@/lib/validation';
import { toast } from '@/store/toast';
import { space, useTheme } from '@/theme';

type Role = 'client' | 'professional';
const roles: [Role, IconName, string, string][] = [
  ['client', 'home-search-outline', 'Necesito contratar profesionales', 'Busca, compara presupuestos y contrata.'],
  ['professional', 'account-hard-hat-outline', 'Soy profesional y quiero ofrecer mis servicios', 'Crea tu perfil, acredita tus competencias y recibe solicitudes.'],
];
export default function SignUp() {
  const { colors } = useTheme();
  const [role, setRole] = useState<Role | null>(null);
  const { control, handleSubmit, formState, setValue } = useForm<z.input<typeof signUpSchema>, unknown, z.output<typeof signUpSchema>>({
    resolver: zodResolver(signUpSchema), defaultValues: { first_name: '', last_name: '', email: '', phone: '', password: '' } });
  const [region, commune, terms] = [useWatch({ control, name: 'region_id' }), useWatch({ control, name: 'commune_id' }), useWatch({ control, name: 'terms' })];
  const err = formState.errors;

  if (!role) return (
    <Screen back title=""><View style={{ gap: space.xs }}><Text variant="display">¿Para qué quieres utilizar MAESTRO?</Text><Text color="textMuted">Prepararemos tu cuenta según lo que elijas.</Text></View>
      <View style={{ gap: space.md }}>{roles.map(([r, icon, t, b]) => <Card key={r} testID={`role-${r}`} label={t} onPress={() => setRole(r)} style={{ padding: space.xl, gap: space.md }}><Icon name={icon} size={32} color="secondary" /><Text variant="heading">{t}</Text><Text color="textMuted">{b}</Text></Card>)}</View></Screen>);

  const submit = handleSubmit(async (v) => {
    const { data, error } = await supabase.auth.signUp({ email: v.email, password: v.password, options: { data: { role, first_name: v.first_name, last_name: v.last_name, phone: normalizePhone(v.phone), commune_id: v.commune_id, terms_version: LEGAL_VERSION } } });
    if (error) return toast(errorMessage(error), 'danger');
    if (data.session) router.replace('/'); else router.replace({ pathname: '/auth/verify', params: { email: v.email } });
  });
  const text = (name: 'first_name' | 'last_name' | 'email' | 'phone' | 'password', label: string, extra: object = {}) =>
    <Controller control={control} name={name} render={({ field, fieldState }) => <Input testID={name} label={label} value={field.value} onChangeText={field.onChange} onBlur={field.onBlur} error={fieldState.error?.message} {...extra} />} />;
  return (
    <Screen back title="Crear cuenta" footer={<Button testID="submit" title="Crear cuenta" loading={formState.isSubmitting} onPress={() => void submit()} />}>
      <Card style={{ flexDirection: 'row', alignItems: 'center' }}><Icon name={role === 'client' ? 'home-search-outline' : 'account-hard-hat-outline'} color="secondary" /><Text variant="label" style={{ flex: 1 }}>{role === 'client' ? 'Cuenta de cliente' : 'Cuenta profesional'}</Text><Button small variant="ghost" title="Cambiar" onPress={() => setRole(null)} /></Card>
      <View style={{ gap: space.lg }}>
        {text('first_name', 'Nombre', { autoComplete: 'given-name' })}{text('last_name', 'Apellido', { autoComplete: 'family-name' })}
        {text('email', 'Correo electrónico', { keyboardType: 'email-address', autoCapitalize: 'none', autoComplete: 'email' })}
        {text('phone', 'Teléfono celular', { keyboardType: 'phone-pad', placeholder: '9 1234 5678', autoComplete: 'tel' })}
        {text('password', 'Contraseña', { secureTextEntry: true, autoComplete: 'new-password', hint: 'Mínimo 8 caracteres, con letras y números' })}
        <CommunePicker region={region} commune={commune} errors={{ region: err.region_id?.message, commune: err.commune_id?.message }}
          onRegion={(r) => setValue('region_id', r as number, { shouldValidate: formState.isSubmitted })} onCommune={(c) => setValue('commune_id', c as number, { shouldValidate: formState.isSubmitted && c !== null })} />
        <View style={{ gap: 6 }}><Pressable testID="terms" accessibilityRole="checkbox" accessibilityState={{ checked: !!terms }} accessibilityLabel="Acepto los términos de uso y la política de privacidad" onPress={() => setValue('terms', (terms ? undefined : true) as true, { shouldValidate: formState.isSubmitted })} style={{ flexDirection: 'row', gap: space.md, alignItems: 'center', minHeight: 44 }}>
          <View style={{ width: 24, height: 24, borderRadius: 7, borderWidth: 1.5, borderColor: terms ? colors.primary : colors.placeholder, backgroundColor: terms ? colors.primary : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{terms ? <Icon name="check" size={16} color="onPrimary" /> : null}</View>
          <Text variant="label" style={{ flex: 1 }}>Acepto los términos de uso y la política de privacidad</Text></Pressable>
          {err.terms ? <Text variant="caption" color="danger">{err.terms.message}</Text> : null}
          <View style={{ flexDirection: 'row', gap: space.sm }}><Button small variant="ghost" title="Leer términos" onPress={() => router.push('/legal/terms')} /><Button small variant="ghost" title="Leer privacidad" onPress={() => router.push('/legal/privacy')} /></View></View>
      </View>
    </Screen>
  );
}
