import { useState } from 'react';
import { View } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { useAdminVerifications, useReviewVerification } from '@/api/admin';
import { ask, Badge, Button, Card, Chip, EmptyState, ErrorState, Line, Notice, Screen, SkeletonList, Text } from '@/components/ui';
import { reviewState } from '@/lib/domain';
import { errorMessage } from '@/lib/errors';
import { longDate } from '@/lib/format';
import { signedUrl } from '@/lib/upload';
import { toast } from '@/store/toast';
import { space } from '@/theme';

const openFile = (path: string) => void signedUrl('documents', path).then((u) => WebBrowser.openBrowserAsync(u)).catch((e) => toast(errorMessage(e), 'danger'));
export default function Verifications() {
  const [kind, setKind] = useState<'identity' | 'certification'>('identity');
  const { data, isPending, isError, refetch } = useAdminVerifications();
  const review = useReviewVerification();
  const decide = async (id: string, approve: boolean) => {
    const note = await ask(approve ? { title: 'Aprobar', body: kind === 'identity' ? '¿La cédula, el RUT, el nombre y la selfie coinciden?' : '¿Contrastaste el número con el registro de la institución emisora?', input: { label: 'Nota interna (opcional)' }, confirm: 'Aprobar' } : { title: 'Rechazar', input: { label: 'Motivo (lo verá el profesional)', required: true, multiline: true }, confirm: 'Rechazar', danger: true });
    if (note !== null) review.mutate({ kind, id, approve, note: note || undefined });
  };
  const buttons = (id: string) => <View style={{ flexDirection: 'row', gap: space.sm }}><Button small variant="danger" title="Rechazar" onPress={() => void decide(id, false)} style={{ flex: 1 }} /><Button small title="Aprobar" onPress={() => void decide(id, true)} style={{ flex: 1 }} /></View>;
  const pendingFirst = <T extends { status: string }>(rows: T[]) => [...rows].sort((a, b) => Number(b.status === 'pending') - Number(a.status === 'pending'));
  const rows = data ? (kind === 'identity' ? data.identities : data.certifications).length : 0;
  const n = (r: { status: string }[] | undefined) => r?.filter((x) => x.status === 'pending').length ?? 0;
  return <Screen wide back title="Verificaciones" onRefresh={refetch}><View style={{ flexDirection: 'row', gap: space.sm }}><Chip label={`Identidad (${n(data?.identities)})`} selected={kind === 'identity'} onPress={() => setKind('identity')} /><Chip label={`Certificaciones (${n(data?.certifications)})`} selected={kind === 'certification'} onPress={() => setKind('certification')} /></View>
    {kind === 'certification' ? <Notice icon="shield-search">Para licencias SEC, confirma número, clase y vigencia en el buscador oficial de la SEC. Un documento por sí solo no basta.</Notice> : null}
    {isPending ? <SkeletonList /> : isError ? <ErrorState onRetry={() => void refetch()} /> : rows === 0 ? <EmptyState icon="shield-check-outline" title="Nada por revisar" body="Las nuevas solicitudes aparecerán aquí." /> : <View style={{ gap: space.md }}>
      {kind === 'identity' ? pendingFirst(data.identities).map((v) => <Card key={v.id}><Badge {...reviewState[v.status]} /><Text variant="strong">{v.users.first_name} {v.users.last_name}</Text><Line label="RUT" value={v.rut} /><Line label="Enviada" value={longDate(v.created_at)} />{v.reviewed_at ? <Line label="Revisada" value={longDate(v.reviewed_at)} /> : null}{v.review_note ? <Text variant="caption">{v.review_note}</Text> : null}{v.front_path === 'demo' ? <Badge label="Dato de demostración, sin documentos" tone="warning" /> : <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}><Button small variant="secondary" title="Frente" onPress={() => openFile(v.front_path)} /><Button small variant="secondary" title="Reverso" onPress={() => openFile(v.back_path)} /><Button small variant="secondary" title="Selfie" onPress={() => openFile(v.selfie_path)} /></View>}{v.status === 'pending' ? buttons(v.id) : null}</Card>)
        : pendingFirst(data.certifications).map((c) => <Card key={c.id}><Badge {...reviewState[c.status]} /><Text variant="strong">{c.credential_types.name}</Text><Line label="Profesional" value={c.professional_profiles.display_name} /><Line label="Título" value={c.title} /><Line label="Institución" value={c.issuer} /><Line label="Identificador" value={c.identifier} /><Line label="Vencimiento" value={c.expires_on ? longDate(c.expires_on) : 'No indica'} />{c.reviewed_at ? <Line label="Revisada" value={longDate(c.reviewed_at)} /> : null}{c.review_note ? <Text variant="caption">{c.review_note}</Text> : null}{c.document_path === 'demo' ? <Badge label="Dato de demostración, sin documento" tone="warning" /> : <Button small variant="secondary" title="Ver documento" onPress={() => openFile(c.document_path)} />}{c.status === 'pending' ? buttons(c.id) : null}</Card>)}</View>}</Screen>;
}
