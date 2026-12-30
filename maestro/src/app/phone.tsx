import { useState } from 'react';
import { View } from 'react-native';
import { useAction } from '@/api/client';
import { Badge, Button, goBack, Input, Notice, Screen } from '@/components/ui';
import { supabase } from '@/lib/supabase';
import { normalizePhone } from '@/lib/validation';
import { useSession, useUser } from '@/store/session';
import { space } from '@/theme';

export default function Phone() {
  const u = useUser();
  const [phone, setPhone] = useState(u.phone ?? '');
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState('');
  const value = normalizePhone(phone);
  const send = useAction(async () => { const { error } = await supabase.auth.updateUser({ phone: value! }); if (error) throw error; }, { success: 'Te enviamos un SMS', onDone: () => setSent(true) });
  const verify = useAction(async () => { const { error } = await supabase.auth.verifyOtp({ phone: value!, token: code, type: 'phone_change' }); if (error) throw error; await useSession.getState().refresh(); }, { success: 'Teléfono verificado', onDone: goBack });
  return <Screen back title="Teléfono"><Badge label={u.phone_verified_at ? 'Verificado' : 'Sin verificar'} tone={u.phone_verified_at ? 'success' : 'warning'} /><Notice icon="lock-outline">Tu número no se muestra a otras personas. Usa el chat para coordinar.</Notice>
    <View style={{ gap: space.lg }}><Input label="Teléfono celular" value={phone} onChangeText={(t) => { setPhone(t); setSent(false); }} keyboardType="phone-pad" error={phone && !value ? 'Ingresa un celular chileno, por ejemplo 9 1234 5678' : undefined} />
      {sent ? <><Input label="Código recibido por SMS" value={code} onChangeText={(t) => setCode(t.replace(/\D/g, '').slice(0, 6))} keyboardType="number-pad" autoComplete="one-time-code" /><Button title="Verificar" disabled={code.length !== 6} loading={verify.isPending} onPress={() => verify.mutate(undefined)} /></>
        : <Button title="Enviar código" disabled={!value} loading={send.isPending} onPress={() => send.mutate(undefined)} />}</View></Screen>;
}
