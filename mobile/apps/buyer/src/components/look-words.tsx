import { useEffect } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from '@remai/core/src/anim';
import { ChevronUp } from '@remai/core/src/icons';
import { Photo, Press, Txt, c, font, money, type Product, tr, SEP } from '@remai/core';
import { openProduct } from '../lib/morph';
import { useTakeLook } from './look-sheet';

/** Each line rises into place from behind its own edge, one after the other. */
function Rise({ go, i, children }: { go: boolean; i: number; children: React.ReactNode }) {
  const still = useReducedMotion();
  const k = useSharedValue(still ? 1 : 0);
  useEffect(() => { if (go && !still) k.value = withDelay(80 + i * 90, withTiming(1, { duration: 900, easing: Easing.bezier(0.16, 1, 0.3, 1) })); }, [go, i, k, still]);
  const a = useAnimatedStyle(() => ({ opacity: k.value, transform: [{ translateY: (1 - k.value) * 46 }] }));
  return <View style={{ overflow: 'hidden' }}><Animated.View style={a}>{children}</Animated.View></View>;
}

/** What is said over a look: its name, its price, and one button for all of it. */
/** The same on a computer, where the words have half of the window: the name in very large letters and every piece of the look. */
export function DeskWords({ p, extras, go, onOpen, W }: { p: Product; extras: Product[]; go: boolean; onOpen: () => void; W: number }) {
  const all = [p, ...extras], look = useTakeLook(all), total = all.reduce((n, x) => n + x.price, 0), size = Math.round(Math.max(48, Math.min(104, W * (p.name.length > 15 ? 0.05 : 0.06))));
  return (
    <View style={{ gap: 34 }} pointerEvents="box-none">
      <Pressable accessibilityRole="link" accessibilityLabel={`${p.name}${SEP}${money(p.price)}`} onPress={onOpen}>
        <Rise go={go} i={0}><Txt v="hero" numberOfLines={3} style={{ fontSize: size, lineHeight: Math.round(size * 1.34), paddingBottom: Math.round(size * 0.24), marginBottom: -Math.round(size * 0.1) }}>{p.name}</Txt></Rise>
        <Rise go={go} i={1}><Txt color={c.accent} style={{ fontFamily: font.title, fontSize: 26, lineHeight: 42 }}>{money(p.price)}</Txt></Rise>
      </Pressable>
      {extras.length ? (
        <Rise go={go} i={2}>
          <View style={{ flexDirection: 'row', gap: 18 }}>
            {extras.map((x) => (
              <Press key={x.id} accessibilityRole="link" accessibilityLabel={`${x.name}${SEP}${money(x.price)}`} onPress={(e) => openProduct(x.id, e.currentTarget)} style={{ width: 132, gap: 8 }}>
                <View {...({ dataSet: { photo: '' } } as object)} style={{ borderRadius: 4, overflow: 'hidden' }}><Photo path={x.images[0]} small style={{ width: 132, height: 168 }} /></View>
                <View><Txt color={c.ink} numberOfLines={1}>{x.name}</Txt><Txt color={c.muted}>{money(x.price)}</Txt></View>
              </Press>
            ))}
          </View>
        </Rise>
      ) : null}
      <Rise go={go} i={3}>
        <Press accessibilityRole="button" onPress={look.go} style={{ width: '100%', maxWidth: 420, minHeight: 62, borderRadius: 31, backgroundColor: c.ink, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 28 }}>
          <Txt color={c.onButton} style={{ fontFamily: font.medium, fontSize: 17 }}>{extras.length ? tr('خدي الطلّة كاملة', 'Get the look') : tr('ضيفيها للسلة', 'Add to bag')}</Txt>
          <Txt color={c.onButton} style={{ fontFamily: font.title, fontSize: 17 }}>{money(total)}</Txt>
        </Press>
      </Rise>
      {look.sheet}
    </View>
  );
}

export function LookWords({ p, extras, go, hint, onOpen }: { p: Product; extras: Product[]; go: boolean; hint: boolean; onOpen: () => void }) {
  const all = [p, ...extras], look = useTakeLook(all), total = all.reduce((n, x) => n + x.price, 0);
  return (
    <View style={{ paddingHorizontal: 22, gap: 18 }} pointerEvents="box-none">
      <Pressable accessibilityRole="link" accessibilityLabel={`${p.name}${SEP}${money(p.price)}`} onPress={onOpen}>
        <Rise go={go} i={0}><Txt v="hero" numberOfLines={2} style={{ fontSize: p.name.length > 15 ? 36 : 42, lineHeight: p.name.length > 15 ? 52 : 60, paddingBottom: 9, marginBottom: -6 }}>{p.name}</Txt></Rise>
        <Rise go={go} i={1}><Txt color={c.accent} style={{ fontFamily: font.title, fontSize: 19, lineHeight: 30 }}>{money(p.price)}</Txt></Rise>
      </Pressable>
      <Rise go={go} i={2}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <Press accessibilityRole="button" onPress={look.go} style={{ flex: 1, minHeight: 56, borderRadius: 28, backgroundColor: c.ink, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 22 }}>
            <Txt color={c.onButton} style={{ fontFamily: font.medium, fontSize: 15 }}>{extras.length ? tr('خدي الطلّة كاملة', 'Get the look') : tr('ضيفيها للسلة', 'Add to bag')}</Txt>
            <Txt color={c.onButton} style={{ fontFamily: font.title, fontSize: 15 }}>{money(total)}</Txt>
          </Press>
          {extras.length ? (
            <Press accessibilityRole="button" accessibilityLabel={`${tr('شوفي قطع الطلّة', 'See the pieces of the look')}: ${extras.map((x) => x.name).join(SEP)}`} onPress={look.choose} style={{ flexDirection: 'row' }}>
              {extras.map((x, i) => <Photo key={x.id} path={x.images[0]} small style={{ width: 46, height: 56, borderRadius: 4, borderWidth: 1.5, borderColor: '#FFF', marginStart: i ? -26 : 0 }} />)}
            </Press>
          ) : null}
        </View>
      </Rise>
      {hint ? <View style={{ alignItems: 'center', marginTop: -4, marginBottom: -8 }}><ChevronUp size={18} color={c.ink} strokeWidth={1.4} /><Txt v="small" color={c.ink}>{tr('اسحبي لفوق', 'Swipe up')}</Txt></View> : null}
      {look.sheet}
    </View>
  );
}
