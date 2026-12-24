import { useEffect } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { ChevronUp } from '@remai/core/src/icons';
import { Photo, Press, Txt, c, font, money, type Product } from '@remai/core';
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
export function LookWords({ p, extras, go, hint }: { p: Product; extras: Product[]; go: boolean; hint: boolean }) {
  const all = [p, ...extras], look = useTakeLook(all), total = all.reduce((n, x) => n + x.price, 0);
  return (
    <View style={{ paddingHorizontal: 22, gap: 18 }} pointerEvents="box-none">
      <Pressable accessibilityRole="link" accessibilityLabel={`${p.name}، ${money(p.price)}`} onPress={() => router.push(`/product/${p.id}`)}>
        <Rise go={go} i={0}><Txt v="hero" numberOfLines={2} style={{ fontSize: p.name.length > 15 ? 36 : 42, lineHeight: p.name.length > 15 ? 52 : 60 }}>{p.name}</Txt></Rise>
        <Rise go={go} i={1}><Txt color="#FFF" style={{ fontFamily: font.title, fontSize: 17, lineHeight: 28 }}>{money(p.price)}</Txt></Rise>
      </Pressable>
      <Rise go={go} i={2}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <Press accessibilityRole="button" onPress={look.go} style={{ flex: 1, minHeight: 56, borderRadius: 28, backgroundColor: '#FFF', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 22 }}>
            <Txt color={c.ink} style={{ fontFamily: font.medium, fontSize: 15 }}>{extras.length ? 'خدي الطلّة كاملة' : 'ضيفيها للسلة'}</Txt>
            <Txt color={c.ink} style={{ fontFamily: font.title, fontSize: 15 }}>{money(total)}</Txt>
          </Press>
          {extras.length ? (
            <Press accessibilityRole="button" accessibilityLabel={`شوفي قطع الطلّة: ${extras.map((x) => x.name).join('، ')}`} onPress={look.choose} style={{ flexDirection: 'row' }}>
              {extras.map((x, i) => <Photo key={x.id} path={x.images[0]} small style={{ width: 46, height: 56, borderRadius: 4, borderWidth: 1.5, borderColor: '#FFF', marginRight: i ? -26 : 0 }} />)}
            </Press>
          ) : null}
        </View>
      </Rise>
      {hint ? <View style={{ alignItems: 'center', marginTop: -4, marginBottom: -8 }}><ChevronUp size={18} color="#FFF" strokeWidth={1.4} /><Txt v="small" color="#FFF">اسحبي الحرير لفوق</Txt></View> : null}
      {look.sheet}
    </View>
  );
}
