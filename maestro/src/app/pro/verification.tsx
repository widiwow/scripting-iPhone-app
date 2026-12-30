import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useCredentialTypes } from '@/api/catalog';
import { useMyProfile, useSubmitCertification, useSubmitIdentity, useVerification } from '@/api/professional-account';
import { Badge, Button, Card, DateField, ErrorState, Icon, Input, Notice, Screen, Section, Select, Sheet, SkeletonList, Text } from '@/components/ui';
import { reviewState, verificationLevels } from '@/lib/domain';
import { errorMessage } from '@/lib/errors';
import { longDate } from '@/lib/format';
import { pickDocument, upload, type LocalFile } from '@/lib/upload';
import { cleanRut, isValidRut } from '@/lib/validation';
import { useUser } from '@/store/session';
import { toast } from '@/store/toast';
import { radius, space, useTheme } from '@/theme';

function FileField({ label, file, onPick }: { label: string; file: LocalFile | null; onPick: (f: LocalFile) => void }) {
  const { colors } = useTheme();
  return <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${file ? 'adjuntado' : 'adjuntar'}`} onPress={() => void pickDocument().then((f) => { if (f) onPick(f); }).catch((e) => toast(errorMessage(e), 'danger'))} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 54, borderWidth: 1.5, borderStyle: 'dashed', borderColor: file ? colors.success : colors.placeholder, borderRadius: radius.md, paddingHorizontal: space.md }}>
    <Icon name={file ? 'check-circle' : 'paperclip'} color={file ? 'success' : 'secondary'} /><Text variant="label" style={{ flex: 1 }}>{label}</Text><Text variant="caption">{file ? 'Cambiar' : 'Adjuntar'}</Text></Pressable>;
}
export default function Verification() {
  const u = useUser();
  const profile = useMyProfile().data;
  const { data, isPending, isError, refetch } = useVerification();
  const { data: types } = useCredentialTypes();
  const [open, setOpen] = useState<'identity' | 'cert' | null>(null);
  const [busy, setBusy] = useState(false);
  const [rut, setRut] = useState('');
  const [files, setFiles] = useState<{ front: LocalFile | null; back: LocalFile | null; selfie: LocalFile | null; cert: LocalFile | null }>({ front: null, back: null, selfie: null, cert: null });
  const [cert, setCert] = useState<{ code: string | null; title: string; issuer: string; identifier: string; expires: string | null }>({ code: null, title: '', issuer: '', identifier: '', expires: null });
  const close = () => { setOpen(null); setFiles({ front: null, back: null, selfie: null, cert: null }); setCert({ code: null, title: '', issuer: '', identifier: '', expires: null }); };
  const identity = useSubmitIdentity(close);
  const certification = useSubmitCertification(close);
  if (isPending) return <Screen back title="Verificación"><SkeletonList /></Screen>;
  if (isError) return <Screen back title="Verificación"><ErrorState onRetry={() => void refetch()} /></Screen>;
  const guard = async (fn: () => Promise<void>) => { setBusy(true); try { await fn(); } catch (e) { toast(errorMessage(e), 'danger'); } finally { setBusy(false); } };
  const sendIdentity = () => guard(async () => { const [f, b, s] = await Promise.all([files.front!, files.back!, files.selfie!].map((x) => upload('documents', u.id, x))); identity.mutate({ p_rut: cleanRut(rut), p_front: f!, p_back: b!, p_selfie: s! }); });
  const type = types?.find((t) => t.code === cert.code);
  const sendCert = () => guard(async () => { certification.mutate({ p_code: cert.code!, p_title: cert.title.trim() || type!.name, p_issuer: type!.family === 'general' ? cert.issuer.trim() : type!.issuer, p_identifier: cert.identifier.trim(), p_expires: cert.expires ?? undefined, p_document: await upload('documents', u.id, files.cert!) }); });
  const id = data.identity;
  return (
    <Screen back title="Verificación" onRefresh={refetch}>
      {profile ? <Card><Text variant="caption">Tu nivel</Text><Text variant="title">Nivel {profile.verification_level}: {verificationLevels[profile.verification_level]}</Text>{verificationLevels.slice(1).map((l, i) => <View key={l} style={{ flexDirection: 'row', gap: space.sm, alignItems: 'center' }}><Icon name={i < profile.verification_level ? 'check-circle' : 'circle-outline'} size={18} color={i < profile.verification_level ? 'success' : 'placeholder'} /><Text variant="label" color={i < profile.verification_level ? 'text' : 'textMuted'}>{l}</Text></View>)}</Card> : null}
      <Notice icon="account-check-outline">Una persona del equipo revisa cada documento. Subir un archivo no otorga ninguna insignia.</Notice>
      <Section title="Identidad"><Card>{id ? <><Badge {...reviewState[id.status]} label={id.status === 'approved' ? 'Identidad verificada' : reviewState[id.status].label} /><Text variant="caption">Enviada el {longDate(id.created_at)}</Text>{id.status === 'rejected' && id.review_note ? <Text>Motivo: {id.review_note}</Text> : null}</> : <Text color="textMuted">Cédula por ambos lados y una selfie. Solo la verá el equipo de verificación.</Text>}{!id || id.status === 'rejected' ? <Button testID="start-identity" small title={id ? 'Enviar nuevamente' : 'Verificar identidad'} onPress={() => setOpen('identity')} /> : null}</Card></Section>
      <Section title="Certificaciones" action="Agregar" onAction={() => setOpen('cert')}>{data.certifications.length === 0 ? <Card><Text color="textMuted">Agrega tu licencia SEC para ofrecer trabajos eléctricos o de gas, u otros títulos de tu oficio.</Text><Button small variant="secondary" title="Agregar certificación" onPress={() => setOpen('cert')} /></Card> : data.certifications.map((c) => <Card key={c.id}><Badge {...reviewState[c.status]} /><Text variant="strong">{c.title}</Text><Text variant="caption">{c.issuer} · N.º {c.identifier}{c.expires_on ? ` · vence el ${longDate(c.expires_on)}` : ''}</Text>{c.status === 'rejected' && c.review_note ? <Text>Motivo: {c.review_note}</Text> : null}</Card>)}</Section>
      <Sheet visible={open === 'identity'} onClose={close} title="Verificar identidad"><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: space.lg, gap: space.lg }}><Input testID="rut" label="RUT" value={rut} onChangeText={(t) => setRut(cleanRut(t))} autoCapitalize="characters" placeholder="12345678-5" maxLength={12} error={rut.length > 8 && !isValidRut(rut) ? 'El RUT no es válido' : undefined} /><FileField label="Cédula, lado frontal" file={files.front} onPick={(front) => setFiles({ ...files, front })} /><FileField label="Cédula, reverso" file={files.back} onPick={(back) => setFiles({ ...files, back })} /><FileField label="Selfie sosteniendo tu cédula" file={files.selfie} onPick={(selfie) => setFiles({ ...files, selfie })} />
        <Text variant="caption">Usaremos estos documentos solo para comprobar tu identidad, según la política de privacidad.</Text><Button title="Enviar a revisión" disabled={!isValidRut(rut) || !files.front || !files.back || !files.selfie} loading={busy || identity.isPending} onPress={() => void sendIdentity()} /></ScrollView></Sheet>
      <Sheet visible={open === 'cert'} onClose={close} title="Agregar certificación"><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: space.lg, gap: space.lg }}><Select label="Tipo de credencial" value={cert.code} options={(types ?? []).map((t) => ({ value: t.code, label: t.name, hint: t.scope }))} onChange={(code) => setCert({ ...cert, code })} />{type ? <Notice>{type.scope}</Notice> : null}
        {type?.family === 'general' ? <><Input label="Nombre del título o certificado" value={cert.title} onChangeText={(title) => setCert({ ...cert, title })} maxLength={120} /><Input label="Institución emisora" value={cert.issuer} onChangeText={(issuer) => setCert({ ...cert, issuer })} maxLength={120} /></> : null}
        <Input label={type && type.family !== 'general' ? 'Número de licencia SEC' : 'Número o identificador'} value={cert.identifier} onChangeText={(identifier) => setCert({ ...cert, identifier })} maxLength={60} /><DateField label="Vencimiento (si corresponde)" value={cert.expires} onChange={(expires) => setCert({ ...cert, expires })} clearable /><FileField label="Documento de respaldo (imagen o PDF)" file={files.cert} onPick={(c) => setFiles({ ...files, cert: c })} />
        <Button title="Enviar a revisión" disabled={!type || !cert.identifier.trim() || !files.cert || (type.family === 'general' && (!cert.title.trim() || !cert.issuer.trim()))} loading={busy || certification.isPending} onPress={() => void sendCert()} /></ScrollView></Sheet>
    </Screen>
  );
}
