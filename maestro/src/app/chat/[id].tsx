import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, FlatList, TextInput, View } from 'react-native';
import { useConversation, useMessages, useSendMessage } from '@/api/inbox';
import { PhotoStrip } from '@/components/cards';
import { EmptyState, ErrorState, Icon, IconButton, Screen, Text } from '@/components/ui';
import { errorMessage } from '@/lib/errors';
import { shortDate, time } from '@/lib/format';
import { pickImages, upload } from '@/lib/upload';
import { useUser } from '@/store/session';
import { toast } from '@/store/toast';
import { font, radius, space, useTheme } from '@/theme';

export default function Chat() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const me = useUser();
  const { colors } = useTheme();
  const conversation = useConversation(id);
  const messages = useMessages(id);
  const send = useSendMessage(id);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const c = conversation.data;
  if (conversation.isFetched && !c) return <Screen back title="Chat"><EmptyState icon="message-off-outline" title="Conversación no disponible" body="No existe o no tienes acceso." /></Screen>;
  const submit = () => { const body = text.trim(); if (!body) return; setText(''); send.mutate({ body }, { onError: () => setText(body) }); };
  const photo = async () => {
    try { const [f] = await pickImages(); if (!f) return; setBusy(true); await send.mutateAsync({ body: '', image: await upload('chat', me.id, f) }); }
    catch (e) { toast(errorMessage(e), 'danger'); } finally { setBusy(false); }
  };
  const rows = messages.data ?? [];
  return (
    <Screen back scroll={false} title={c ? (c.client_id === me.id ? c.professional_name : c.client_name) : 'Chat'} right={c?.bookings ? <IconButton name="clipboard-text-outline" label="Ver contratación" onPress={() => router.push({ pathname: '/booking/[id]', params: { id: c.bookings!.id } })} /> : undefined}>
      {c?.bookings ? <Text variant="caption" style={{ paddingHorizontal: space.lg }}>{c.subject} · {c.bookings.code}</Text> : null}
      {messages.isError ? <ErrorState onRetry={() => void messages.refetch()} /> : messages.isPending ? <ActivityIndicator style={{ flex: 1 }} color={colors.secondary} /> : rows.length === 0 ? <View style={{ flex: 1 }}><EmptyState icon="message-text-outline" title="Inicia la conversación" body="Por tu seguridad, mantén los acuerdos y pagos dentro de MAESTRO." /></View> :
        <FlatList inverted data={rows} keyExtractor={(m) => m.id} style={{ flex: 1 }} contentContainerStyle={{ padding: space.lg, gap: 6 }} renderItem={({ item: m, index }) => {
          const mine = m.sender_id === me.id; const prev = rows[index + 1]; const newDay = !prev || shortDate(prev.created_at) !== shortDate(m.created_at);
          return <View>{newDay ? <Text variant="caption" center style={{ paddingVertical: space.md }}>{shortDate(m.created_at)}</Text> : null}<View style={{ alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '82%', backgroundColor: mine ? colors.primary : colors.surface, borderWidth: 1, borderColor: mine ? colors.primary : colors.border, borderRadius: radius.lg, borderBottomRightRadius: mine ? 5 : radius.lg, borderBottomLeftRadius: mine ? radius.lg : 5, paddingHorizontal: 14, paddingVertical: 9, gap: 4 }}>
            {m.image_path ? <PhotoStrip bucket="chat" paths={[m.image_path]} /> : null}{m.body ? <Text selectable color={mine ? 'onPrimary' : 'text'}>{m.body}</Text> : null}
            <View style={{ flexDirection: 'row', alignSelf: 'flex-end', alignItems: 'center', gap: 4 }}><Text style={{ fontSize: 11, lineHeight: 14, opacity: 0.75 }} color={mine ? 'onPrimary' : 'textMuted'}>{time(m.created_at)}</Text>{mine ? <View accessibilityLabel={m.read_at ? 'Leído' : 'Enviado'}><Icon name={m.read_at ? 'check-all' : 'check'} size={14} color={m.read_at ? 'accent' : 'onPrimary'} /></View> : null}</View></View></View>; }} />}
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: space.xs, padding: space.sm, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.surface }}>
        {busy ? <ActivityIndicator style={{ width: 44, height: 44 }} color={colors.secondary} /> : <IconButton name="image-plus-outline" label="Enviar fotografía" color="secondary" onPress={() => void photo()} />}
        <TextInput testID="message-input" accessibilityLabel="Mensaje" placeholder="Escribe un mensaje" placeholderTextColor={colors.placeholder} value={text} onChangeText={setText} multiline maxLength={2000} style={{ flex: 1, minHeight: 44, maxHeight: 120, borderRadius: 22, backgroundColor: colors.surfaceAlt, paddingHorizontal: space.lg, paddingVertical: 11, fontFamily: font.regular, fontSize: 16, color: colors.text, outlineStyle: 'none' } as object} />
        <IconButton name="send" label="Enviar" color={text.trim() ? 'primary' : 'placeholder'} onPress={submit} /></View>
    </Screen>
  );
}
