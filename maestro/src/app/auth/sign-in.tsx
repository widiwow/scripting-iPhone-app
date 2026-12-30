import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { View } from 'react-native';
import { Button, Input, Screen, Text } from '@/components/ui';
import { errorMessage } from '@/lib/errors';
import { supabase } from '@/lib/supabase';
import { signInSchema } from '@/lib/validation';
import { toast } from '@/store/toast';
import { space } from '@/theme';

export default function SignIn() {
  const { control, handleSubmit, formState } = useForm({ resolver: zodResolver(signInSchema), defaultValues: { email: '', password: '' } });
  const submit = handleSubmit(async ({ email, password }) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (!error) return router.replace('/');
    toast(errorMessage(error), 'danger');
    if (/not confirmed/i.test(error.message)) { void supabase.auth.resend({ type: 'signup', email }); router.push({ pathname: '/auth/verify', params: { email } }); }
  });
  return (
    <Screen back title="">
      <View style={{ gap: space.xs }}><Text variant="display">Hola de nuevo</Text><Text color="textMuted">Ingresa con tu correo y contraseña.</Text></View>
      <View style={{ gap: space.lg }}>
        <Controller control={control} name="email" render={({ field, fieldState }) => <Input testID="email" label="Correo electrónico" value={field.value} onChangeText={field.onChange} onBlur={field.onBlur} error={fieldState.error?.message} keyboardType="email-address" autoCapitalize="none" autoComplete="email" />} />
        <Controller control={control} name="password" render={({ field, fieldState }) => <Input testID="password" label="Contraseña" value={field.value} onChangeText={field.onChange} onBlur={field.onBlur} error={fieldState.error?.message} secureTextEntry autoComplete="current-password" onSubmitEditing={() => void submit()} />} />
        <Button testID="submit" title="Ingresar" loading={formState.isSubmitting} onPress={() => void submit()} />
        <Button variant="ghost" title="Olvidé mi contraseña" onPress={() => router.push('/auth/recover')} />
      </View>
    </Screen>
  );
}
