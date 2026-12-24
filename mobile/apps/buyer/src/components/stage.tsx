import { useEffect, useMemo, type ReactNode } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';
import { Photo, Press, Txt, c, font, money, type Product } from '@remai/core';
import { cutOf, photosOf, type World } from '../lib/world';

/** Beams from behind the star, as on a painted film poster. */
export function Rays({ world, size }: { world: World; size: number }) {
  const d = useMemo(() => {
    const n = 16, r = 50; let s = '';
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, b = a + Math.PI / n; s += `M50 50L${50 + r * Math.cos(a)} ${50 + r * Math.sin(a)}L${50 + r * Math.cos(b)} ${50 + r * Math.sin(b)}Z`; }
    return s;
  }, []);
  return <Svg width={size} height={size} viewBox="0 0 100 100"><Path d={d} fill={world.glow} fillOpacity={0.5} /><Circle cx={50} cy={50} r={17} fill={world.glow} /></Svg>;
}

/** The deep-coloured ledge the star stands behind. */
export function Ledge({ world, width, children, style }: { world: World; width: number; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ position: 'absolute', left: 0, right: 0, bottom: 0 }, style]}>
      <Svg width={width} height={44} viewBox="0 0 100 44" preserveAspectRatio="none" style={{ marginBottom: -1 }}><Path d="M0 44V34Q50 -26 100 34V44Z" fill={world.deep} /></Svg>
      <View style={{ backgroundColor: world.deep }}>{children}</View>
    </View>
  );
}

// Rakkas letters are about this wide next to their height; long and short names both fill the poster.
const NARROW = /[اأإآلديرزو1\sـ]/;
const span = (s: string) => [...s].reduce((n, ch) => n + (ch === ' ' ? 0.22 : NARROW.test(ch) ? 0.3 : 0.52), 0);
/** One word, as large as the poster allows, for the star to stand in front of. */
export function PosterTitle({ text, world, width, max = 190 }: { text: string; world: World; width: number; max?: number }) {
  const word = text.split(' ')[0], size = Math.min(max, (width * 0.96) / span(word));
  return <Text accessible={false} numberOfLines={1} style={{ fontFamily: font.title, fontSize: size, lineHeight: size * 1.7, marginVertical: -size * 0.25, color: '#FFF', textAlign: 'center', textShadowColor: world.deep, textShadowOffset: { width: 0, height: Math.max(3, size * 0.045) }, textShadowRadius: 0.5 }}>{word}</Text>;
}

/** The piece on its own when there is a cut-out, or its photo as a small print. */
export function Piece({ p, w, h, low }: { p: Product; w: number; h: number; low?: boolean }) {
  const cut = cutOf(p);
  if (cut) return <Photo path={cut} small contentFit="contain" contentPosition={low ? 'bottom' : 'center'} style={{ width: w, height: h, backgroundColor: 'transparent' }} />;
  return <Photo path={photosOf(p)[0]} small style={{ width: w * 0.82, height: h, borderRadius: 14, borderWidth: 4, borderColor: '#FFF' }} />;
}

/** A piece floating beside the star with its price on a tag. */
export function Sticker({ p, world, size, tilt, wait, onPress }: { p: Product; world: World; size: number; tilt: number; wait: number; onPress: () => void }) {
  const still = useReducedMotion();
  const b = useSharedValue(0);
  useEffect(() => { if (!still) b.value = withDelay(wait, withRepeat(withTiming(1, { duration: 2300, easing: Easing.inOut(Easing.sin) }), -1, true)); }, [b, still, wait]);
  const bob = useAnimatedStyle(() => ({ transform: [{ translateY: -4 + b.value * 9 }, { rotate: `${tilt + b.value * 4}deg` }] }));
  return (
    <Press accessibilityRole="link" accessibilityLabel={`${p.name}، ${money(p.price)}`} onPress={onPress} style={{ alignItems: 'center', width: size }}>
      <Animated.View style={[{ filter: [{ dropShadow: { offsetX: 0, offsetY: 8, standardDeviation: 7, color: `${world.deep}66` } }] }, bob]}><Piece p={p} w={size} h={size} low /></Animated.View>
      <View style={{ marginTop: -6, backgroundColor: '#FFF', borderRadius: 14, paddingHorizontal: 11, paddingVertical: 2 }}><Txt v="small" color={c.ink} style={{ fontFamily: font.bold }}>{money(p.price)}</Txt></View>
    </Press>
  );
}

/** The lit backdrop: beams turning slowly behind whoever stands in front. */
export function Backdrop({ world, size, top, style }: { world: World; size: number; top: number; style?: StyleProp<ViewStyle> }) {
  const still = useReducedMotion();
  const r = useSharedValue(0);
  useEffect(() => { if (!still) r.value = withRepeat(withTiming(1, { duration: 90_000, easing: Easing.linear }), -1); }, [r, still]);
  const turn = useAnimatedStyle(() => ({ transform: [{ rotate: `${r.value * 360}deg` }] }));
  return <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden', alignItems: 'center' }, style]}><Animated.View style={[{ position: 'absolute', top: top - size / 2, width: size, height: size }, turn]}><Rays world={world} size={size} /></Animated.View></View>;
}
