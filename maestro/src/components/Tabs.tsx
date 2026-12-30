import { Tabs } from 'expo-router/js-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useUnread } from '@/api/inbox';
import { font, useTheme } from '@/theme';
import { Icon, type IconName } from './ui';

export interface TabItem { name: string; title: string; icon: IconName; active: IconName }
export function AppTabs({ items }: { items: TabItem[] }) {
  const { colors } = useTheme();
  const unread = useUnread();
  const { bottom } = useSafeAreaInsets();
  return (
    <Tabs screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.background }, tabBarActiveTintColor: colors.primary, tabBarInactiveTintColor: colors.textMuted,
      tabBarLabelStyle: { fontFamily: font.medium, fontSize: 10, lineHeight: 14 }, tabBarItemStyle: { paddingHorizontal: 0 }, tabBarStyle: { height: 60 + bottom, paddingTop: 5, paddingBottom: bottom + 5, backgroundColor: colors.surface, borderTopColor: colors.border }, tabBarBadgeStyle: { backgroundColor: colors.danger, color: colors.surface, fontSize: 10 } }}>
      {items.map((t) => <Tabs.Screen key={t.name} name={t.name} options={{ title: t.title, tabBarBadge: t.name === 'messages' && unread ? unread : undefined,
        tabBarIcon: ({ focused }) => <Icon name={focused ? t.active : t.icon} color={focused ? 'primary' : 'textMuted'} size={24} /> }} />)}
    </Tabs>
  );
}
