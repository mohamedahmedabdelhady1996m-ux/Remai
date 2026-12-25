import { useEffect, useState, type ReactNode } from 'react';
import {
  ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
  type PressableProps, type StyleProp, type TextInputProps, type TextProps, type TextStyle, type ViewStyle,
} from 'react-native';
import { Image, type ImageProps } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronLeft, ChevronRight, X, type LucideIcon } from './icons';
import { router } from 'expo-router';
import { create } from 'zustand';
import { c, font } from './theme';
import { errorText, photo } from './format';
import { EN, setLang, tr } from './lang';

// ------------------------------------------------------------------ text
const T = StyleSheet.create({
  hero: { fontFamily: font.light, fontSize: 40, lineHeight: 56, color: c.ink },
  title: { fontFamily: font.title, fontSize: 25, lineHeight: 38, color: c.ink },
  heading: { fontFamily: font.title, fontSize: 19, lineHeight: 30, color: c.ink },
  body: { fontFamily: font.body, fontSize: 14.5, lineHeight: 24, color: c.ink },
  strong: { fontFamily: font.medium, fontSize: 14.5, lineHeight: 24, color: c.ink },
  small: { fontFamily: font.body, fontSize: 13, lineHeight: 20, color: c.muted },
  number: { fontFamily: font.title, fontSize: 26, lineHeight: 36, color: c.ink },
});
const RLM = EN ? '' : '\u200f'; // makes lines that start with a Latin size or code still read right to left
// In English a customer's Arabic name or address still starts where the rest of the page does.
const LTR = EN ? ({ textAlign: 'left', writingDirection: 'ltr' } as const) : null;
export function Txt({ v = 'body', color, style, children, ...p }: TextProps & { v?: keyof typeof T; color?: string }) {
  return <Text {...p} style={[T[v], LTR, color ? { color } : null, style]}>{p.selectable ? null : RLM}{children}</Text>;
}

/** Web previews need the direction on the element; phones take it from the app. */
export function Rtl({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const web = Platform.OS === 'web' ? ({ dir: EN ? 'ltr' : 'rtl', lang: EN ? 'en' : 'ar' } as object) : null;
  return <View {...web} style={[{ flex: 1 }, style]}>{children}</View>;
}

// ------------------------------------------------------------------ actions
type Kind = 'primary' | 'gold' | 'light' | 'outline' | 'plain' | 'danger';
export function Button({ title, kind = 'primary', icon: Icon, busy, disabled, style, ...p }:
  Omit<PressableProps, 'style' | 'children'> & { title: string; kind?: Kind; icon?: LucideIcon; busy?: boolean; style?: StyleProp<ViewStyle> }) {
  const off = disabled || busy;
  const fg = { primary: c.onButton, gold: '#35091A', light: '#1D1214', outline: c.ink, plain: c.goldInk, danger: c.rose }[kind];
  const foil = kind === 'primary' && c.foil.length > 1 ? (c.foil as [string, string]) : null;
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!off, busy: !!busy }} disabled={off} {...p}
      style={({ pressed }) => [s.btn, s[kind], { opacity: disabled && !busy ? 0.4 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] }, style]}>
      {foil ? <LinearGradient colors={foil} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} /> : null}
      {busy ? <ActivityIndicator color={fg} /> : <>
        {Icon ? <Icon size={19} color={fg} /> : null}
        <Text style={{ fontFamily: font.medium, fontSize: 15.5, lineHeight: 24, color: fg, textAlign: 'center' }}>{title}</Text>
      </>}
    </Pressable>
  );
}
export function IconButton({ icon: Icon, label, color = c.ink, size = 22, ...p }: Omit<PressableProps, 'children'> & { icon: LucideIcon; label: string; color?: string; size?: number }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} hitSlop={4} {...p} style={s.iconBtn}>
      <Icon size={size} color={color} />
    </Pressable>
  );
}
export function Chip({ title, on, onPress, disabled }: { title: string; on?: boolean; onPress?: () => void; disabled?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: !!on, disabled: !!disabled }} onPress={onPress} disabled={disabled}
      style={[s.chip, on && s.chipOn, disabled && { opacity: 0.4 }]}>
      <Text style={{ fontFamily: font.medium, fontSize: 14, lineHeight: 22, color: on ? c.onButton : c.ink, textDecorationLine: disabled ? 'line-through' : 'none' }}>{title}</Text>
    </Pressable>
  );
}
/** The two languages, each in its own name. */
export function LangChips() {
  return <View style={{ flexDirection: 'row', gap: 8 }}><Chip title="العربية" on={!EN} onPress={() => EN && setLang('ar')} /><Chip title="English" on={EN} onPress={() => EN || setLang('en')} /></View>;
}
export function ChipRow({ children }: { children: ReactNode }) {
  return <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}>{children}</ScrollView>;
}

// ------------------------------------------------------------------ input
export function Field({ label, hint, error, style, ...p }: TextInputProps & { label: string; hint?: string; error?: string | null }) {
  const [focus, setFocus] = useState(false);
  return (
    <View style={[{ gap: 6 }, style as ViewStyle]}>
      <Txt v="small" color={c.ink} style={{ fontFamily: font.medium }}>{label}</Txt>
      <TextInput accessibilityLabel={label} placeholderTextColor="#A8979B" {...p}
        onFocus={(e) => { setFocus(true); p.onFocus?.(e); }} onBlur={(e) => { setFocus(false); p.onBlur?.(e); }}
        style={[s.input, p.multiline && { minHeight: 88, textAlignVertical: 'top' }, focus && { borderColor: c.gold }, error ? { borderColor: c.rose } : null]} />
      {error ? <Txt v="small" color={c.rose}>{error}</Txt> : hint ? <Txt v="small">{hint}</Txt> : null}
    </View>
  );
}
export function Toggle({ label, hint, value, onChange }: { label: string; hint?: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <Pressable accessibilityRole="switch" accessibilityLabel={label} accessibilityState={{ checked: value }} onPress={() => onChange(!value)} style={s.toggle}>
      <View style={{ flex: 1 }}><Txt>{label}</Txt>{hint ? <Txt v="small">{hint}</Txt> : null}</View>
      <View style={[s.track, value && { backgroundColor: c.accent }]}><View style={[s.knob, value && { backgroundColor: '#FFF', marginStart: 22 }]} /></View>
    </Pressable>
  );
}
export function Stepper({ value, min = 1, max = 20, onChange }: { value: number; min?: number; max?: number; onChange: (n: number) => void }) {
  const b = (t: string, label: string, n: number, off: boolean) => (
    <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={off} onPress={() => onChange(n)} style={[s.step, off && { opacity: 0.3 }]}>
      <Text style={{ fontFamily: font.bold, fontSize: 20, lineHeight: 26, color: c.ink }}>{t}</Text>
    </Pressable>
  );
  const more = b('+', tr('زوّد', 'More'), value + 1, value >= max), less = b('−', tr('قلّل', 'Fewer'), value - 1, value <= min);
  return (
    <View style={s.stepper}>
      {EN ? less : more}
      <Txt v="strong" style={{ minWidth: 26, textAlign: 'center' }}>{value}</Txt>
      {EN ? more : less}
    </View>
  );
}

// ------------------------------------------------------------------ layout
export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[s.card, style]}>{children}</View>;
}
export function Line({ label, value, strong, color }: { label: string; value: string; strong?: boolean; color?: string }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
      <Txt v={strong ? 'strong' : 'body'} color={strong ? c.ink : c.muted} style={{ flexShrink: 1 }}>{label}</Txt>
      <Txt v={strong ? 'strong' : 'body'} color={color}>{value}</Txt>
    </View>
  );
}
export function Tag({ title, tone = 'gold' }: { title: string; tone?: 'gold' | 'green' | 'rose' | 'plain' }) {
  const [bg, fg] = { gold: [c.goldTint, c.goldInk], green: [c.greenTint, c.green], rose: [c.roseTint, c.rose], plain: [c.tissue, c.muted] }[tone];
  return <View style={{ backgroundColor: bg, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2, alignSelf: 'flex-start' }}><Txt v="small" color={fg} style={{ fontFamily: font.medium }}>{title}</Txt></View>;
}
/** The store's bar is light; the owner's stays dark. */
export const bar = { light: false };
/** The arrow that goes back points to where the line starts. */
export const Back = EN ? ChevronLeft : ChevronRight;
/** The arrow at the end of a row that leads somewhere. */
export const Onward = EN ? ChevronRight : ChevronLeft;
/** Top bar: page name, back when there is somewhere to go back to, optional action. */
export function Bar({ title, back, right }: { title?: ReactNode; back?: boolean; right?: ReactNode }) {
  const { top } = useSafeAreaInsets();
  return (
    <View style={{ backgroundColor: bar.light ? c.page : c.tissue, paddingTop: top }}>
      <View style={[s.bar, s.column]}>
        {back ? <IconButton icon={Back} label={tr('رجوع', 'Back')} color={c.ink} size={26} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} /> : null}
        <View style={{ flex: 1, paddingHorizontal: back ? 0 : 8 }}>
          {typeof title === 'string' ? <Text accessibilityRole="header" numberOfLines={1} style={{ fontFamily: font.title, fontSize: bar.light ? 26 : 19, lineHeight: 42, color: c.ink }}>{title}</Text> : title}
        </View>
        {right}
      </View>
    </View>
  );
}
/** Scrolling page with room for the keyboard and an optional pinned footer. */
export function Page({ children, footer, bg = c.page, refresh }: { children: ReactNode; footer?: ReactNode; bg?: string; refresh?: React.ComponentProps<typeof ScrollView>['refreshControl'] }) {
  const { bottom } = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView style={{ flex: 1, minHeight: 0, backgroundColor: bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" refreshControl={refresh} contentContainerStyle={[s.column, { padding: 16, gap: 16, paddingBottom: footer ? 24 : 32 + bottom }]}>{children}</ScrollView>
      {footer ? <View style={[s.footer, { paddingBottom: 12 + bottom }]}><View style={[s.column, { gap: 10 }]}>{footer}</View></View> : null}
    </KeyboardAvoidingView>
  );
}
export function Empty({ icon: Icon, title, text, action, onAction }: { icon?: LucideIcon; title: string; text?: string; action?: string; onAction?: () => void }) {
  return (
    <View style={{ alignItems: 'center', paddingVertical: 56, paddingHorizontal: 32, gap: 8 }}>
      {Icon ? <Icon size={34} color={c.gold} strokeWidth={1.5} /> : null}
      <Txt v="heading" style={{ textAlign: 'center' }}>{title}</Txt>
      {text ? <Txt color={c.muted} style={{ textAlign: 'center' }}>{text}</Txt> : null}
      {action ? <Button title={action} onPress={onAction} style={{ marginTop: 12, paddingHorizontal: 28 }} /> : null}
    </View>
  );
}
export function Loading() { return <View style={{ padding: 48 }}><ActivityIndicator color={c.gold} size="large" /></View>; }
export function Failed({ error, retry }: { error: unknown; retry: () => void }) {
  return <Empty title={tr('الصفحة ماحمّلتش', 'This page didn’t load')} text={errorText(error)} action={tr('جرّب تاني', 'Try again')} onAction={retry} />;
}
export function Photo({ path, small, style, ...p }: Omit<ImageProps, 'source'> & { path?: string | null; small?: boolean }) {
  if (!path) return <View style={[{ backgroundColor: c.line, alignItems: 'center', justifyContent: 'center' }, style as ViewStyle]}><Text style={{ fontFamily: font.title, color: c.gold, fontSize: 18 }}>{tr('ريماي', 'Remai')}</Text></View>;
  return <Image source={{ uri: photo(path, small) }} contentFit="cover" transition={150} cachePolicy="disk" {...p} style={[{ backgroundColor: c.line }, style]} />;
}

// ------------------------------------------------------------------ sheets, questions and notices
export function Sheet({ open, onClose, title, children, footer }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode }) {
  const { bottom } = useSafeAreaInsets();
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose}>
      <Rtl>
        <KeyboardAvoidingView style={{ flex: 1, justifyContent: 'flex-end' }} behavior="padding" enabled={Platform.OS !== 'web'}>
          <Pressable accessibilityLabel={tr('قفل', 'Close')} onPress={onClose} style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(42,11,23,0.42)' }]} />
          <View accessibilityViewIsModal style={[s.sheet, s.column, { paddingBottom: 20 + bottom }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Txt v="heading" style={{ flex: 1 }}>{title}</Txt>
              <IconButton icon={X} label={tr('قفل النافذة', 'Close')} onPress={onClose} />
            </View>
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 14 }}>{children}</ScrollView>
            {footer}
          </View>
        </KeyboardAvoidingView>
      </Rtl>
    </Modal>
  );
}

type Question = { title: string; text?: string; yes: string; danger?: boolean; done: (v: boolean) => void };
const useHost = create<{ q: Question | null; note: { text: string; bad: boolean } | null }>(() => ({ q: null, note: null }));
let timer: ReturnType<typeof setTimeout>;
export function notify(text: string, bad = false) {
  clearTimeout(timer);
  useHost.setState({ note: { text, bad } });
  timer = setTimeout(() => useHost.setState({ note: null }), bad ? 3800 : 2200);
}
export const notifyError = (e: unknown) => notify(errorText(e), true);
export const confirm = (q: Omit<Question, 'done'>) => new Promise<boolean>((done) => useHost.setState({ q: { ...q, done } }));

/** Mounted once per app. */
export function Host() {
  const { q, note } = useHost();
  const { top } = useSafeAreaInsets();
  const [last, setLast] = useState<Question | null>(null);
  useEffect(() => { if (q) setLast(q); }, [q]);
  const shown = q ?? last;
  const end = (v: boolean) => { q?.done(v); useHost.setState({ q: null }); };
  return (
    <>
      <Sheet open={!!q} onClose={() => end(false)} title={shown?.title ?? ''}>
        {shown?.text ? <Txt color={c.muted}>{shown.text}</Txt> : null}
        <Button title={shown?.yes ?? ''} kind={shown?.danger ? 'danger' : 'primary'} onPress={() => end(true)} />
        <Button title={tr('رجوع', 'Go back')} kind="plain" onPress={() => end(false)} />
      </Sheet>
      {note ? (
        <View pointerEvents="none" style={[s.note, { top: 64 + top, backgroundColor: note.bad ? c.rose : c.ink }]} accessibilityLiveRegion="polite">
          <Txt color="#FFF" style={{ textAlign: 'center', fontFamily: font.medium }}>{note.text}</Txt>
        </View>
      ) : null}
    </>
  );
}

const s = StyleSheet.create({
  btn: { overflow: 'hidden', minHeight: 54, borderRadius: 27, paddingHorizontal: 20, paddingVertical: 12, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' },
  primary: { backgroundColor: c.button },
  gold: { backgroundColor: c.goldLight },
  light: { backgroundColor: '#FFF' },
  outline: { borderWidth: 1, borderColor: c.ink },
  plain: {},
  danger: { backgroundColor: c.roseTint },
  iconBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  chip: { minHeight: 40, minWidth: 44, borderRadius: 20, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: c.paper, borderWidth: 1, borderColor: c.line },
  chipOn: { backgroundColor: c.button, borderColor: c.button },
  input: { minHeight: 50, borderRadius: 4, borderWidth: 1, borderColor: c.line, backgroundColor: c.paper, paddingHorizontal: 14, paddingVertical: 11, fontFamily: font.body, fontSize: 16, color: c.ink, ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as unknown as TextStyle) : null) },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 },
  track: { width: 52, height: 30, borderRadius: 15, backgroundColor: c.onButton === '#FFFFFF' ? '#CDBDBE' : '#E3CBCC', padding: 3 },
  knob: { width: 24, height: 24, borderRadius: 12, backgroundColor: c.paper },
  stepper: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: c.line, borderRadius: 22, backgroundColor: c.paper },
  step: { width: 44, height: 42, alignItems: 'center', justifyContent: 'center' },
  card: { backgroundColor: c.paper, borderRadius: 6, padding: 16, gap: 10 },
  bar: { minHeight: 56, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8 },
  footer: { backgroundColor: c.paper, borderTopWidth: 1, borderColor: c.line, paddingHorizontal: 16, paddingTop: 12 },
  /** On a computer, pages to read and fill in keep to a comfortable width. */
  column: { width: '100%', maxWidth: 660, alignSelf: 'center' },
  sheet: { backgroundColor: c.paper, borderTopStartRadius: 18, borderTopEndRadius: 18, paddingHorizontal: 20, paddingTop: 12, gap: 10, maxHeight: '88%' },
  note: { position: 'absolute', start: 16, end: 16, borderWidth: 1, borderColor: c.gold, borderRadius: 14, paddingVertical: 12, paddingHorizontal: 18, maxWidth: 528, marginHorizontal: 'auto' },
});
