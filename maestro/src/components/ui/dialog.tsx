import { useEffect, useState } from 'react';
import { Modal, Pressable, View } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { create } from 'zustand';
import { useToast } from '@/store/toast';
import { radius, space, useTheme } from '@/theme';
import { Button, Icon } from './basics';
import { Input } from './forms';
import { Text } from './Text';

interface Options { title: string; body?: string; confirm?: string; danger?: boolean; input?: { label: string; required?: boolean; multiline?: boolean; numeric?: boolean } }
interface State { options: Options | null; resolve: ((v: string | null) => void) | null }
const useDialog = create<State>(() => ({ options: null, resolve: null }));

/** Muestra un diálogo y espera la respuesta: texto (posiblemente vacío) si confirma, null si cancela. */
export const ask = (options: Options) => new Promise<string | null>((resolve) => { useDialog.getState().resolve?.(null); useDialog.setState({ options, resolve }); });

export function DialogHost() {
  const { options } = useDialog();
  return options ? <DialogBody key={options.title} options={options} /> : null;
}
function DialogBody({ options }: { options: Options }) {
  const { colors } = useTheme();
  const [text, setText] = useState('');
  const close = (v: string | null) => { const r = useDialog.getState().resolve; useDialog.setState({ options: null, resolve: null }); r?.(v); };
  return (
    <Modal visible transparent animationType="fade" onRequestClose={() => close(null)}>
      <View style={{ flex: 1, backgroundColor: colors.overlay, alignItems: 'center', justifyContent: 'center', padding: space.xl }}>
        <Pressable accessibilityLabel="Cerrar" onPress={() => close(null)} style={{ position: 'absolute', inset: 0 }} />
        <View accessibilityViewIsModal style={{ width: '100%', maxWidth: 420, backgroundColor: colors.surface, borderRadius: radius.lg, padding: space.xl, gap: space.md }}>
          <Text variant="heading">{options.title}</Text>{options.body ? <Text color="textMuted">{options.body}</Text> : null}
          {options.input ? <Input label={options.input.label} value={text} onChangeText={setText} multiline={options.input.multiline} keyboardType={options.input.numeric ? 'number-pad' : 'default'} autoFocus maxLength={500} /> : null}
          <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.xs }}><Button variant="secondary" title="Volver" onPress={() => close(null)} style={{ flex: 1 }} />
            <Button testID="dialog-confirm" variant={options.danger ? 'danger' : 'primary'} title={options.confirm ?? 'Confirmar'} disabled={options.input?.required && !text.trim()} onPress={() => close(text.trim())} style={{ flex: 1 }} /></View>
        </View>
      </View>
    </Modal>
  );
}

export function ToastHost() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { message, tone, id, hide } = useToast();
  useEffect(() => { if (!message) return; const t = setTimeout(hide, 3800); return () => clearTimeout(t); }, [id, message, hide]);
  if (!message) return null;
  const icon = tone === 'success' ? 'check-circle' : tone === 'danger' ? 'alert-circle' : 'information';
  return <Animated.View key={id} entering={FadeInUp.duration(220)} exiting={FadeOutUp.duration(160)} style={{ position: 'absolute', top: insets.top + 8, left: space.lg, right: space.lg, alignItems: 'center', pointerEvents: 'box-none' }}>
    <Pressable onPress={hide} accessibilityRole="alert" style={{ maxWidth: 480, flexDirection: 'row', alignItems: 'center', gap: space.sm, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: space.md, boxShadow: '0px 6px 24px rgba(0,0,0,0.16)' }}>
      <Icon name={icon} color={tone === 'success' ? 'success' : tone === 'danger' ? 'danger' : 'info'} size={20} /><Text variant="label" style={{ flexShrink: 1 }}>{message}</Text></Pressable></Animated.View>;
}
