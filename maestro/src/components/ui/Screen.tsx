import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, RefreshControl, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MAX_WIDTH, space, useTheme } from '@/theme';
import { IconButton } from './basics';
import { Text } from './Text';

interface Props {
  title?: string; back?: boolean; right?: ReactNode; children: ReactNode; footer?: ReactNode;
  /** false = el contenido maneja su propio desplazamiento (listas, chat). */
  scroll?: boolean; onRefresh?: () => Promise<unknown>; wide?: boolean;
}
export const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

export function Screen({ title, back, right, children, footer, scroll = true, onRefresh, wide }: Props) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);
  const width = { width: '100%', maxWidth: wide ? 1080 : MAX_WIDTH, alignSelf: 'center' } as const;
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: colors.background, paddingTop: insets.top }}>
      {title != null || back ? (
        <View style={[width, { flexDirection: 'row', alignItems: 'center', minHeight: 56, paddingHorizontal: back ? space.xs : space.lg, paddingRight: space.sm }]}>
          {back ? <IconButton name="chevron-left" label="Volver" onPress={goBack} /> : null}
          <Text variant={back ? 'heading' : 'title'} numberOfLines={1} style={{ flex: 1 }}>{title}</Text>{right}
        </View>) : null}
      {scroll ? (
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}
          refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} tintColor={colors.secondary} onRefresh={() => { setRefreshing(true); void onRefresh().finally(() => setRefreshing(false)); }} /> : undefined}
          contentContainerStyle={[width, { padding: space.lg, paddingTop: title != null || back ? space.sm : space.lg, paddingBottom: space.xxl + (footer ? 0 : insets.bottom), gap: space.xl }]}>{children}</ScrollView>
      ) : <View style={[width, { flex: 1 }]}>{children}</View>}
      {footer ? <View style={{ borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.surface }}>
        <View style={[width, { padding: space.md, paddingBottom: Math.max(insets.bottom, space.md), gap: space.sm }]}>{footer}</View></View> : null}
    </KeyboardAvoidingView>
  );
}
