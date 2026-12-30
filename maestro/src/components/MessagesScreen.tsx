import { router } from 'expo-router';
import { View } from 'react-native';
import { useConversations } from '@/api/inbox';
import { relative } from '@/lib/format';
import { publicUrl } from '@/lib/upload';
import { useUser } from '@/store/session';
import { space, useTheme } from '@/theme';
import { Avatar, Card, EmptyState, ErrorState, Screen, SkeletonList, Text } from './ui';

export function MessagesScreen() {
  const me = useUser();
  const { colors } = useTheme();
  const { data, isPending, isError, refetch } = useConversations();
  return <Screen title="Mensajes" onRefresh={refetch}>{isPending ? <SkeletonList /> : isError ? <ErrorState onRetry={() => void refetch()} /> : data.length === 0 ? <EmptyState icon="message-outline" title="Sin conversaciones" body={me.role === 'client' ? 'Escríbele a un profesional desde su perfil o contrata un servicio para conversar.' : 'Aquí aparecerán los mensajes de tus clientes.'} />
    : <View style={{ gap: space.sm }}>{data.map((c) => { const mine = c.client_id === me.id; const name = mine ? c.professional_name : c.client_name;
      return <Card key={c.id} testID="conversation" label={`Conversación con ${name}${c.unread ? `, ${c.unread} sin leer` : ''}`} onPress={() => router.push({ pathname: '/chat/[id]', params: { id: c.id } })} style={{ flexDirection: 'row', gap: space.md, alignItems: 'center' }}>
        <Avatar name={name} uri={mine ? publicUrl('avatars', c.professional_profiles.avatar_path) : null} /><View style={{ flex: 1, gap: 1 }}><View style={{ flexDirection: 'row', gap: space.sm }}><Text variant="strong" numberOfLines={1} style={{ flex: 1 }}>{name}</Text><Text variant="caption">{relative(c.last_message_at)}</Text></View><Text variant="caption" color="secondary">{c.bookings ? `${c.subject} · ${c.bookings.code}` : c.subject}</Text><Text variant={c.unread ? 'label' : 'caption'} numberOfLines={1}>{c.last_message ?? 'Inicia la conversación'}</Text></View>
        {c.unread ? <View style={{ minWidth: 20, height: 20, borderRadius: 10, backgroundColor: colors.secondary, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 }}><Text variant="caption" color="surface" style={{ fontSize: 11 }}>{c.unread}</Text></View> : null}</Card>; })}</View>}</Screen>;
}
