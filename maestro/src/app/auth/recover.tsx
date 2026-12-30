import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { useAction } from '@/api/client';
import { Button, Input, Screen, Text } from '@/components/ui';
import { supabase } from '@/lib/supabase';
import { email as emailSchema, password as passwordSchema } from '@/lib/validation';
import { space } from '@/theme';

export default function Recover() {
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const send = useAction(async () => { const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase()); if (error) throw error; }, { onDone: () => setStep('code') });
  const change = useAction(async () => {
    const { error } = await supabase.auth.verifyOtp({ email: email.trim().toLowerCase(), token: code, type: 'recovery' });
    if (error) throw error;
    const update = await supabase.auth.updateUser({ password });
    if (update.error) throw update.error;
  }, { success: 'Contraseña actualizada', onDone: () => router.replace('/') });
  const weak = password ? passwordSchema.safeParse(password).error?.issues[0]?.message : undefined;
  return (
    <Screen back title=""><View style={{ gap: space.xs }}><Text variant="display">Recupera tu contraseña</Text>
      <Text color="textMuted">{step === 'email' ? 'Te enviaremos un código a tu correo.' : `Si ${email.trim()} tiene una cuenta, recibirá un código de 6 dígitos.`}</Text></View>
      {step === 'email' ? <View style={{ gap: space.lg }}><Input label="Correo electrónico" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
        <Button title="Enviar código" disabled={!emailSchema.safeParse(email).success} loading={send.isPending} onPress={() => send.mutate(undefined)} /></View>
        : <View style={{ gap: space.lg }}><Input label="Código" value={code} onChangeText={(t) => setCode(t.replace(/\D/g, '').slice(0, 6))} keyboardType="number-pad" autoComplete="one-time-code" />
          <Input label="Nueva contraseña" value={password} onChangeText={setPassword} secureTextEntry autoComplete="new-password" error={weak} />
          <Button title="Cambiar contraseña" disabled={code.length !== 6 || !password || !!weak} loading={change.isPending} onPress={() => change.mutate(undefined)} /><Button variant="ghost" title="Reenviar código" onPress={() => send.mutate(undefined)} /></View>}
    </Screen>
  );
}
