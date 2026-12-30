import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { useAction } from '@/api/client';
import { Button, Input, Screen, Text } from '@/components/ui';
import { supabase } from '@/lib/supabase';
import { space } from '@/theme';

export default function VerifyEmail() {
  const { email = '' } = useLocalSearchParams<{ email: string }>();
  const [code, setCode] = useState('');
  const verify = useAction(async (token: string) => { const { error } = await supabase.auth.verifyOtp({ email, token, type: 'email' }); if (error) throw error; }, { success: 'Correo confirmado', onDone: () => router.replace('/') });
  const resend = useAction(async () => { const { error } = await supabase.auth.resend({ type: 'signup', email }); if (error) throw error; }, { success: 'Te enviamos un nuevo código' });
  return (
    <Screen back title=""><View style={{ gap: space.xs }}><Text variant="display">Confirma tu correo</Text><Text color="textMuted">Enviamos un código de 6 dígitos a {email}.</Text></View>
      <View style={{ gap: space.lg }}><Input testID="code" label="Código" value={code} onChangeText={(t) => setCode(t.replace(/\D/g, '').slice(0, 6))} keyboardType="number-pad" autoComplete="one-time-code" style={{ fontSize: 24, letterSpacing: 8 }} />
        <Button testID="submit" title="Confirmar" disabled={code.length !== 6} loading={verify.isPending} onPress={() => verify.mutate(code)} /><Button variant="ghost" title="Reenviar código" loading={resend.isPending} onPress={() => resend.mutate(undefined)} /></View></Screen>
  );
}
