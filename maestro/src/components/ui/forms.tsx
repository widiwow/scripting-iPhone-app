import { useMemo, useState, type ReactNode } from 'react';
import { FlatList, Modal, Pressable, TextInput, View, type TextInputProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MONTHS, digits, longDate, money, toDay } from '@/lib/format';
import { font, radius, space, useTheme } from '@/theme';
import { Button, Icon, IconButton } from './basics';
import { Text } from './Text';

export function Field({ label, error, hint, children }: { label?: string; error?: string; hint?: string; children: ReactNode }) {
  return <View style={{ gap: 6 }}>{label ? <Text variant="label">{label}</Text> : null}{children}
    {error ? <Text variant="caption" color="danger" accessibilityLiveRegion="polite">{error}</Text> : hint ? <Text variant="caption">{hint}</Text> : null}</View>;
}
interface InputProps extends TextInputProps { label?: string; error?: string; hint?: string }
export function Input({ label, error, hint, multiline, secureTextEntry, style, ...rest }: InputProps) {
  const { colors, scheme } = useTheme();
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(true);
  return (
    <Field label={label} error={error} hint={hint}>
      <View style={{ flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: error ? colors.danger : focused ? colors.secondary : colors.border, borderRadius: radius.md, backgroundColor: colors.surface }}>
        <TextInput accessibilityLabel={label ?? rest.placeholder} placeholderTextColor={colors.placeholder} keyboardAppearance={scheme} multiline={multiline} secureTextEntry={secureTextEntry && hidden}
          {...rest} onFocus={(e) => { setFocused(true); rest.onFocus?.(e); }} onBlur={(e) => { setFocused(false); rest.onBlur?.(e); }}
          style={[{ flex: 1, minHeight: multiline ? 112 : 50, paddingHorizontal: space.md, paddingVertical: multiline ? space.md : 0, fontFamily: font.regular, fontSize: 16, color: colors.text, textAlignVertical: multiline ? 'top' : 'center', outlineStyle: 'none' } as object, style]} />
        {secureTextEntry ? <IconButton name={hidden ? 'eye-outline' : 'eye-off-outline'} label={hidden ? 'Mostrar contraseña' : 'Ocultar contraseña'} onPress={() => setHidden(!hidden)} color="textMuted" /> : null}
      </View>
    </Field>
  );
}
export const MoneyInput = ({ value, onChange, ...rest }: Omit<InputProps, 'value' | 'onChange'> & { value: number; onChange: (n: number) => void }) =>
  <Input keyboardType="number-pad" value={value ? money(value) : ''} placeholder="$0" onChangeText={(t) => onChange(digits(t))} {...rest} />;

export function Sheet({ visible, onClose, title, children }: { visible: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, justifyContent: 'flex-end', alignItems: 'center', backgroundColor: colors.overlay }}>
        <Pressable accessibilityLabel="Cerrar" onPress={onClose} style={{ position: 'absolute', inset: 0 }} />
        <View style={{ width: '100%', maxWidth: 620, maxHeight: '86%', backgroundColor: colors.background, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingBottom: Math.max(insets.bottom, space.lg) }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: space.lg, paddingRight: space.sm, paddingTop: space.sm }}><Text variant="heading" style={{ flex: 1 }}>{title}</Text><IconButton name="close" label="Cerrar" onPress={onClose} /></View>
          {children}
        </View>
      </View>
    </Modal>
  );
}

export interface Option<T> { value: T; label: string; hint?: string }
export function Select<T extends string | number>({ label, value, options, onChange, placeholder = 'Seleccionar', error, clearable }: {
  label: string; value: T | null | undefined; options: Option<T>[]; onChange: (v: T | null) => void; placeholder?: string; error?: string; clearable?: boolean }) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const shown = useMemo(() => (q ? options.filter((o) => plain(o.label).includes(plain(q))) : options), [q, options]);
  const current = options.find((o) => o.value === value);
  const pick = (v: T | null) => { onChange(v); setOpen(false); setQ(''); };
  return (
    <Field label={label} error={error}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${current?.label ?? placeholder}`} onPress={() => setOpen(true)}
        style={{ minHeight: 50, flexDirection: 'row', alignItems: 'center', gap: space.sm, borderWidth: 1, borderColor: error ? colors.danger : colors.border, borderRadius: radius.md, backgroundColor: colors.surface, paddingHorizontal: space.md }}>
        <Text color={current ? 'text' : 'placeholder'} numberOfLines={1} style={{ flex: 1, fontSize: 16 }}>{current?.label ?? placeholder}</Text><Icon name="chevron-down" color="placeholder" /></Pressable>
      <Sheet visible={open} onClose={() => setOpen(false)} title={label}>
        {options.length > 9 ? <View style={{ padding: space.lg, paddingBottom: space.sm }}><Input placeholder="Buscar" value={q} onChangeText={setQ} autoCorrect={false} /></View> : null}
        <FlatList data={shown} keyExtractor={(o) => String(o.value)} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: space.lg }}
          ListHeaderComponent={clearable && value != null ? <Button variant="ghost" title="Quitar selección" onPress={() => pick(null)} /> : undefined}
          ListEmptyComponent={<Text color="textMuted" center style={{ padding: space.xl }}>Sin coincidencias</Text>}
          renderItem={({ item }) => <Pressable accessibilityRole="button" accessibilityLabel={item.label} onPress={() => pick(item.value)}
            style={({ pressed }) => ({ minHeight: 52, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: colors.border, opacity: pressed ? 0.6 : 1 })}>
            <View style={{ flex: 1, paddingVertical: space.sm }}><Text variant={item.value === value ? 'strong' : 'body'}>{item.label}</Text>{item.hint ? <Text variant="caption">{item.hint}</Text> : null}</View>
            {item.value === value ? <Icon name="check" color="secondary" /> : null}</Pressable>} />
      </Sheet>
    </Field>
  );
}

export function DateField({ label, value, onChange, error, hint, clearable, max }: { label: string; value: string | null; onChange: (d: string | null) => void; error?: string; hint?: string; clearable?: boolean; max?: string }) {
  const { colors } = useTheme();
  const today = toDay(new Date());
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const first = (month.getDay() + 6) % 7;
  const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells = [...Array<null>(first).fill(null), ...Array.from({ length: count }, (_, i) => i + 1)];
  const move = (n: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1));
  return (
    <Field label={label} error={error} hint={hint}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${value ? longDate(value) : 'sin fecha'}`} onPress={() => setOpen(true)}
        style={{ minHeight: 50, flexDirection: 'row', alignItems: 'center', gap: space.sm, borderWidth: 1, borderColor: error ? colors.danger : colors.border, borderRadius: radius.md, backgroundColor: colors.surface, paddingHorizontal: space.md }}>
        <Icon name="calendar-blank-outline" color="textMuted" size={20} /><Text color={value ? 'text' : 'placeholder'} style={{ flex: 1, fontSize: 16 }}>{value ? longDate(value) : 'Elegir fecha'}</Text></Pressable>
      <Sheet visible={open} onClose={() => setOpen(false)} title={label}>
        <View style={{ padding: space.lg, gap: space.md, width: '100%', maxWidth: 420, alignSelf: 'center' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}><IconButton name="chevron-left" label="Mes anterior" onPress={() => move(-1)} />
            <Text variant="strong" center style={{ flex: 1 }}>{MONTHS[month.getMonth()]} {month.getFullYear()}</Text><IconButton name="chevron-right" label="Mes siguiente" onPress={() => move(1)} /></View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((d) => <Text key={d} variant="caption" center style={{ width: `${100 / 7}%`, paddingBottom: 6 }}>{d}</Text>)}
            {cells.map((n, i) => {
              if (n === null) return <View key={`e${i}`} style={{ width: `${100 / 7}%` }} />;
              const day = toDay(new Date(month.getFullYear(), month.getMonth(), n));
              const off = day < today || (max != null && day > max);
              const on = day === value;
              return <Pressable key={n} disabled={off} accessibilityRole="button" accessibilityLabel={longDate(day)} accessibilityState={{ selected: on, disabled: off }} onPress={() => { onChange(day); setOpen(false); }}
                style={{ width: `${100 / 7}%`, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 22, backgroundColor: on ? colors.primary : 'transparent', opacity: off ? 0.3 : 1 }}>
                <Text variant={day === today ? 'strong' : 'body'} color={on ? 'onPrimary' : 'text'}>{n}</Text></Pressable>;
            })}
          </View>
          {clearable && value ? <Button variant="ghost" title="Quitar fecha" onPress={() => { onChange(null); setOpen(false); }} /> : null}
        </View>
      </Sheet>
    </Field>
  );
}

export function Toggle({ label, hint, value, onChange }: { label: string; hint?: string; value: boolean; onChange: (v: boolean) => void }) {
  const { colors } = useTheme();
  return <Pressable accessibilityRole="switch" accessibilityState={{ checked: value }} accessibilityLabel={label} onPress={() => onChange(!value)} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 48 }}>
    <View style={{ flex: 1 }}><Text variant="strong">{label}</Text>{hint ? <Text variant="caption">{hint}</Text> : null}</View>
    <View style={{ width: 48, height: 28, borderRadius: 14, padding: 3, backgroundColor: value ? colors.secondary : colors.border, alignItems: value ? 'flex-end' : 'flex-start' }}><View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: '#FFFFFF' }} /></View></Pressable>;
}
