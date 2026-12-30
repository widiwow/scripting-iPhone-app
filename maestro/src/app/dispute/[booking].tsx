import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { useOpenDispute } from '@/api/work';
import { PhotoPicker } from '@/components/pickers';
import { Button, goBack, Input, Notice, Screen, Select } from '@/components/ui';
import { disputeReasons } from '@/lib/domain';
import { errorMessage } from '@/lib/errors';
import { uploadAll, type LocalFile } from '@/lib/upload';
import { useUser } from '@/store/session';
import { toast } from '@/store/toast';
import { space } from '@/theme';

export default function Dispute() {
  const { booking } = useLocalSearchParams<{ booking: string }>();
  const user = useUser();
  const [reason, setReason] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [photos, setPhotos] = useState<LocalFile[]>([]);
  const [busy, setBusy] = useState(false);
  const open = useOpenDispute(goBack);
  const submit = async () => {
    setBusy(true);
    try { open.mutate({ p_booking: booking, p_reason: reason!, p_description: text.trim(), p_photos: await uploadAll('disputes', user.id, photos) }); }
    catch (e) { toast(errorMessage(e), 'danger'); } finally { setBusy(false); }
  };
  return (
    <Screen back title="Reportar un problema" footer={<Button testID="submit" title="Abrir disputa" disabled={!reason || text.trim().length < 20} loading={busy || open.isPending} onPress={() => void submit()} />}>
      <Notice icon="scale-balance">El pago queda detenido mientras administración revisa los antecedentes de ambas partes.</Notice>
      <View style={{ gap: space.lg }}><Select label="Motivo" value={reason} options={Object.entries(disputeReasons).map(([value, label]) => ({ value, label }))} onChange={setReason} />
        <Input testID="description" label="¿Qué ocurrió?" multiline value={text} onChangeText={setText} maxLength={3000} hint={text.trim().length < 20 ? 'Mínimo 20 caracteres' : undefined} /><PhotoPicker files={photos} onChange={setPhotos} label="Evidencia (opcional)" /></View>
    </Screen>
  );
}
