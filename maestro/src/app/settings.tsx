import { router } from 'expo-router';
import { useState } from 'react';
import { Platform, Share, View } from 'react-native';
import { useDeleteAccount } from '@/api/account';
import { useAction } from '@/api/client';
import { ask, Button, Card, Chip, Input, Row, Screen, Section, Sheet } from '@/components/ui';
import { pushAvailable, registerPush } from '@/lib/push';
import { supabase, unwrap } from '@/lib/supabase';
import { password as passwordSchema } from '@/lib/validation';
import { usePreferences } from '@/store/preferences';
import { useUser } from '@/store/session';
import { toast } from '@/store/toast';
import { space } from '@/theme';

const themes = [['system', 'Automático'], ['light', 'Claro'], ['dark', 'Oscuro']] as const;
export default function Settings() {
  const u = useUser();
  const { theme, setTheme } = usePreferences();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const weak = password ? passwordSchema.safeParse(password).error?.issues[0]?.message : undefined;
  const change = useAction(async () => { const { error } = await supabase.auth.updateUser({ password }); if (error) throw error; }, { success: 'Contraseña actualizada', onDone: () => { setOpen(false); setPassword(''); } });
  const exportData = useAction(async () => {
    const json = JSON.stringify(await unwrap(supabase.rpc('export_my_data')), null, 2);
    if (Platform.OS === 'web') { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' })); a.download = 'mis-datos-maestro.json'; a.click(); URL.revokeObjectURL(a.href); }
    else await Share.share({ message: json, title: 'Mis datos en MAESTRO' });
  });
  const remove = useDeleteAccount();
  const push = async () => { try { toast((await registerPush(true)) ? 'Notificaciones activadas' : 'Actívalas en los ajustes de tu teléfono.', 'info'); } catch { toast('No pudimos activar las notificaciones.', 'danger'); } };
  return (
    <Screen back title="Privacidad y seguridad">
      <Section title="Apariencia"><View style={{ flexDirection: 'row', gap: space.sm }}>{themes.map(([v, l]) => <Chip key={v} label={l} selected={theme === v} onPress={() => setTheme(v)} />)}</View></Section>
      <Card style={{ gap: 0 }}>{pushAvailable ? <Row icon="bell-ring-outline" title="Activar notificaciones en este teléfono" onPress={() => void push()} /> : null}<Row icon="lock-reset" title="Cambiar contraseña" onPress={() => setOpen(true)} /><Row icon="download-outline" title="Descargar mis datos" subtitle="Copia de tu información personal" onPress={() => exportData.mutate(undefined)} /><Row icon="file-document-outline" title="Términos de uso" onPress={() => router.push('/legal/terms')} /><Row icon="shield-lock-outline" title="Política de privacidad" onPress={() => router.push('/legal/privacy')} />
        {u.role !== 'admin' ? <Row danger icon="account-remove-outline" title="Eliminar mi cuenta" onPress={() => void ask({ title: 'Eliminar mi cuenta', body: 'Borraremos tus datos personales y documentos. Los registros de pagos se conservan sin identificarte. No se puede deshacer. Escribe ELIMINAR para continuar.', input: { label: 'Confirmación', required: true }, confirm: 'Eliminar', danger: true }).then((t) => { if (t === 'ELIMINAR') remove.mutate(undefined); else if (t !== null) toast('La confirmación no coincide.', 'danger'); })} /> : null}</Card>
      <Sheet visible={open} onClose={() => setOpen(false)} title="Cambiar contraseña"><View style={{ padding: space.lg, gap: space.lg }}><Input label="Nueva contraseña" value={password} onChangeText={setPassword} secureTextEntry autoComplete="new-password" error={weak} hint="Mínimo 8 caracteres, con letras y números" /><Button title="Guardar" disabled={!password || !!weak} loading={change.isPending} onPress={() => change.mutate(undefined)} /></View></Sheet>
    </Screen>
  );
}
