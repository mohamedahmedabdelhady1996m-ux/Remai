import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, View, useWindowDimensions, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { Easing, cancelAnimation, interpolate, runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Image, type ImageSource } from 'expo-image';
import * as Haptics from 'expo-haptics';
import { c, satin } from './theme';
import { Txt } from './ui';

const out = Easing.out(Easing.cubic);
const inOut = Easing.inOut(Easing.cubic);

/** A light tap in the hand. Browsers without it stay quiet. */
export const tick = (strong = false) => {
  if (Platform.OS === 'web') return;
  (strong ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success) : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)).catch(() => {});
};

/** Gives under the finger, then springs back. */
const APressable = Animated.createAnimatedComponent(Pressable);
export function Press({ children, style, depth = 0.96, ...p }: Omit<PressableProps, 'style' | 'children'> & { children: ReactNode; style?: StyleProp<ViewStyle>; depth?: number }) {
  const k = useSharedValue(1);
  const a = useAnimatedStyle(() => ({ transform: [{ scale: k.value }] }));
  return (
    <APressable {...p} onPressIn={() => { k.value = withTiming(depth, { duration: 90 }); }} onPressOut={() => { k.value = withSpring(1, { damping: 11, stiffness: 260 }); }} style={[style, a]}>
      {children}
    </APressable>
  );
}

/** Pops each time `beat` changes: the bag count, a liked heart. */
export function Pop({ beat, children, style }: { beat: unknown; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const k = useSharedValue(1);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    k.value = withSequence(withTiming(1.38, { duration: 130, easing: out }), withSpring(1, { damping: 7, stiffness: 220 }));
  }, [beat, k]);
  return <Animated.View style={[style, useAnimatedStyle(() => ({ transform: [{ scale: k.value }] }))]}>{children}</Animated.View>;
}

/** A number that runs up to its value. */
export function useCount(to: number, ms = 900) {
  const still = useReducedMotion();
  const [n, set] = useState(still ? to : 0);
  const from = useRef(0);
  useEffect(() => {
    if (still) { set(to); return; }
    const a = from.current; const t0 = Date.now(); let id = 0;
    const step = () => {
      const t = Math.min(1, (Date.now() - t0) / ms); const v = a + (to - a) * (1 - (1 - t) ** 3);
      from.current = v; set(t === 1 ? to : Math.round(v));
      if (t < 1) id = requestAnimationFrame(step);
    };
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, [to, ms, still]);
  return n;
}

/** Grows from its base, for bars in a chart. */
export function Grow({ children, i = 0, across, style }: { children?: ReactNode; i?: number; across?: boolean; style?: StyleProp<ViewStyle> }) {
  const k = useSharedValue(0);
  useEffect(() => { k.value = withDelay(i * 60, withTiming(1, { duration: 620, easing: out })); }, [i, k]);
  const a = useAnimatedStyle(() => (across ? { transform: [{ scaleX: k.value }] } : { transform: [{ scaleY: k.value }] }));
  return <Animated.View style={[{ transformOrigin: across ? 'right' : 'bottom' }, style, a]}>{children}</Animated.View>;
}

function Band({ upright, k, at, length }: { upright?: boolean; k: SharedValue<number>; at: number; length: number }) {
  const W = 34;
  const a = useAnimatedStyle(() => ({ transform: [upright ? { scaleY: k.value } : { scaleX: k.value }] }));
  return (
    <Animated.View style={[{ position: 'absolute', boxShadow: '0 6px 22px rgba(0,0,0,0.55)' },
      upright ? { left: at - W / 2, top: 0, width: W, height: length, transformOrigin: 'top' } : { top: at - W / 2, left: 0, height: W, width: length, transformOrigin: 'right' }, a]}>
      <LinearGradient colors={satin} start={{ x: 0, y: 0 }} end={upright ? { x: 1, y: 0 } : { x: 0, y: 1 }} style={{ flex: 1 }} />
    </Animated.View>
  );
}

const SPARKS = Array.from({ length: 26 }, (_, i) => ({ a: (i / 26) * Math.PI * 2 + (i % 3) * 0.2, d: 120 + ((i * 47) % 130), s: 4 + ((i * 13) % 7), t: (i * 29) % 160 }));
function Spark({ a, d, s, k }: { a: number; d: number; s: number; t: number; k: SharedValue<number> }) {
  const st = useAnimatedStyle(() => ({
    opacity: interpolate(k.value, [0, 0.12, 0.65, 1], [0, 1, 1, 0]),
    transform: [{ translateX: Math.cos(a) * d * k.value }, { translateY: Math.sin(a) * d * k.value + 70 * k.value * k.value }, { rotate: `${a * 57 + k.value * 260}deg` }, { scale: 1 - k.value * 0.4 }],
  }));
  return <Animated.View style={[{ position: 'absolute', width: s, height: s * 1.7, borderRadius: 1.5, backgroundColor: s % 2 ? c.goldLight : c.gold }, st]} />;
}

/**
 * The store is a gift box seen from above: two halves of a black lid held by a gold ribbon, with the logo as its bow.
 * `open` plays when the app starts: the ribbon slips off and the lid parts over the shop.
 * `wrap` plays when an order is placed: the lid closes over the bag, the ribbon runs round it and is tied.
 */
export function GiftBox({ mode, logo, children, leaving, onGone }: { mode: 'open' | 'wrap'; logo: ImageSource | number; children?: ReactNode; leaving?: boolean; onGone: () => void }) {
  const win = useWindowDimensions();
  const [box, setBox] = useState({ w: Math.min(win.width, Platform.OS === 'web' ? 560 : win.width), h: win.height });
  const still = useReducedMotion();
  const mid = mode === 'wrap' ? box.h * 0.36 : box.h * 0.46;
  const lid = useSharedValue(mode === 'wrap' ? 1 : 0); // 0 closed, 1 off the screen
  const across = useSharedValue(0);
  const down = useSharedValue(0);
  const bow = useSharedValue(0);
  const spark = useSharedValue(0);
  const text = useSharedValue(0);
  const gone = useRef(onGone); gone.current = onGone;
  const done = () => gone.current();

  const leave = (delay: number) => {
    bow.value = withDelay(delay, withTiming(0, { duration: 320, easing: Easing.in(Easing.back(1.4)) }));
    text.value = withDelay(delay, withTiming(0, { duration: 160 }));
    across.value = withDelay(delay + 180, withTiming(0, { duration: 320, easing: inOut }));
    down.value = withDelay(delay + 180, withTiming(0, { duration: 320, easing: inOut }));
    lid.value = withDelay(delay + 420, withTiming(1, { duration: 720, easing: Easing.bezier(0.7, 0, 0.2, 1) }, (ok) => { if (ok) runOnJS(done)(); }));
  };
  useEffect(() => {
    if (still) { lid.value = 0; across.value = 1; down.value = 1; bow.value = 1; text.value = 1; if (mode === 'open') { const t = setTimeout(done, 500); return () => clearTimeout(t); } return; }
    const t0 = mode === 'wrap' ? 480 : 80;
    if (mode === 'wrap') lid.value = withTiming(0, { duration: 460, easing: inOut });
    across.value = withDelay(t0, withTiming(1, { duration: 420, easing: inOut }));
    down.value = withDelay(t0 + 220, withTiming(1, { duration: 480, easing: inOut }));
    bow.value = withDelay(t0 + 560, withSpring(1, { damping: 9, stiffness: 130 }));
    if (mode === 'wrap') {
      spark.value = withDelay(t0 + 640, withTiming(1, { duration: 1500, easing: out }));
      text.value = withDelay(t0 + 820, withTiming(1, { duration: 420, easing: out }));
      const t = setTimeout(() => tick(true), t0 + 600);
      return () => clearTimeout(t);
    }
    leave(1500);
  }, []);
  useEffect(() => { if (leaving) { if (still) done(); else leave(0); } }, [leaving]);

  const top = useAnimatedStyle(() => ({ transform: [{ translateY: -lid.value * (mid + 4) }] }));
  const bottom = useAnimatedStyle(() => ({ transform: [{ translateY: lid.value * (box.h - mid + 4) }] }));
  const knot = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, bow.value * 1.6)), transform: [{ scale: 0.5 + bow.value * 0.5 }, { rotate: `${(1 - bow.value) * -14}deg` }] }));
  const words = useAnimatedStyle(() => ({ opacity: text.value, transform: [{ translateY: (1 - text.value) * 22 }] }));
  const R = mode === 'wrap' ? 104 : 122;
  return (
    <View onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })} pointerEvents={mode === 'open' ? 'none' : 'auto'} accessibilityViewIsModal={mode === 'wrap'} style={[StyleSheet.absoluteFill, { overflow: 'hidden', zIndex: 50 }]}>
      <Animated.View style={[{ position: 'absolute', left: 0, right: 0, top: 0, height: mid + 1, backgroundColor: c.box }, top]} />
      <Animated.View style={[{ position: 'absolute', left: 0, right: 0, top: mid, bottom: 0, backgroundColor: c.box }, bottom]} />
      <Band upright k={down} at={box.w / 2} length={mode === 'wrap' ? mid : box.h} />
      <Band k={across} at={mid} length={box.w} />
      <View style={{ position: 'absolute', left: box.w / 2, top: mid, alignItems: 'center', justifyContent: 'center', width: 0, height: 0 }}>
        {mode === 'wrap' ? SPARKS.map((s, i) => <Spark key={i} {...s} k={spark} />) : null}
        <Animated.View style={[{ position: 'absolute', width: R * 2, height: R * 2, borderRadius: R, backgroundColor: c.box, alignItems: 'center', justifyContent: 'center', boxShadow: `0 0 0 1.5px ${c.gold}, 0 10px 40px rgba(0,0,0,0.8)` }, knot]}>
          <Image source={logo} accessibilityLabel="ريماي" contentFit="contain" style={{ width: R * 1.5, height: R * 1.14 }} />
        </Animated.View>
      </View>
      {children ? <Animated.View style={[{ position: 'absolute', left: 0, right: 0, top: mid + R + 14, bottom: 0 }, words]}>{children}</Animated.View> : null}
    </View>
  );
}

/** Slow drift over a still photograph, so a cover never sits dead on the screen. */
export function Drift({ children, on, ms = 7000 }: { children: ReactNode; on: boolean; ms?: number }) {
  const k = useSharedValue(0);
  const still = useReducedMotion();
  useEffect(() => {
    if (still) return;
    if (on) k.value = withRepeat(withTiming(1, { duration: ms, easing: Easing.inOut(Easing.quad) }), -1, true);
    return () => cancelAnimation(k);
  }, [on, still, k, ms]);
  return <Animated.View style={[StyleSheet.absoluteFill, useAnimatedStyle(() => ({ transform: [{ scale: 1 + k.value * 0.09 }, { translateY: -k.value * 8 }] }))]}>{children}</Animated.View>;
}

/** The card tied to a gift: what a customer can count on, taken from the store's own settings. */
export function GiftTag({ lines }: { lines: { title: string; text: string }[] }) {
  return (
    <View style={{ marginHorizontal: 20, marginTop: 34 }}>
      <View style={{ position: 'absolute', alignSelf: 'center', top: -34, width: 10, height: 52 }}><LinearGradient colors={satin} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1 }} /></View>
      <View style={{ backgroundColor: c.paper, borderRadius: 22, paddingTop: 40, paddingBottom: 22, paddingHorizontal: 22, gap: 16, boxShadow: '0 14px 40px rgba(110,50,50,0.12)' }}>
        <View style={{ position: 'absolute', alignSelf: 'center', top: 12, width: 16, height: 16, borderRadius: 8, borderWidth: 3, borderColor: c.gold, backgroundColor: c.tissue }} />
        {lines.map((l) => (
          <View key={l.title}><Txt v="heading">{l.title}</Txt><Txt color={c.muted}>{l.text}</Txt></View>
        ))}
      </View>
    </View>
  );
}
