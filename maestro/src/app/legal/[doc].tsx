import { useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { Notice, Screen, Text } from '@/components/ui';
import { legal, LEGAL_VERSION } from '@/lib/legal';
import { space } from '@/theme';
export default function Legal() {
  const { doc } = useLocalSearchParams<{ doc: string }>();
  const d = legal[doc === 'privacy' ? 'privacy' : 'terms'];
  return <Screen back title={d.title}><Notice tone="warning" icon="gavel">Borrador pendiente de revisión jurídica. Versión {LEGAL_VERSION}.</Notice>
    {d.sections.map(([t, b]) => <View key={t} style={{ gap: space.xs }}><Text variant="heading">{t}</Text><Text color="textMuted">{b}</Text></View>)}</Screen>;
}
