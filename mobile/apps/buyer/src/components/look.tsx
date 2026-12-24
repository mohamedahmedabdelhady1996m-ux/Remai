import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { interpolate, useAnimatedStyle, useSharedValue, withDelay, withSpring, type SharedValue } from 'react-native-reanimated';
import { Photo, Press, Txt, c, font, money, type Product } from '@remai/core';
import { cutOf, photosOf, worldOf } from '../lib/world';
import { Backdrop, Ledge, PosterTitle, Sticker } from './stage';
import { useTakeLook } from './look-sheet';

const SPOTS = [{ right: '3%', top: '45%', tilt: 8 }, { left: '3%', top: '53%', tilt: -9 }, { left: '5%', top: '31%', tilt: 6 }] as const;

/** One full-screen look: the star piece in its own colour world, what goes with it, and one button for all of it. */
export function Look({ p, extras, i, y, width, height, top, open }: { p: Product; extras: Product[]; i: number; y: SharedValue<number>; width: number; height: number; top: number; open: boolean }) {
  const world = worldOf(p), cut = cutOf(p);
  const all = [p, ...extras];
  const look = useTakeLook(all);
  const total = all.reduce((n, x) => n + x.price, 0);
  const come = useSharedValue(i ? 1 : 0); // the first star steps forward as the curtain opens
  useEffect(() => { if (open) come.value = withDelay(120, withSpring(1, { damping: 13, stiffness: 90 })); }, [open, come]);
  const at = (v: number) => { 'worklet'; return Math.max(-1, Math.min(1, v / height - i)); };
  const title = useAnimatedStyle(() => { const k = at(y.value); return { opacity: interpolate(Math.abs(k), [0, 0.75], [1, 0]), transform: [{ translateY: k * height * 0.34 + (1 - come.value) * 60 }] }; });
  const star = useAnimatedStyle(() => { const k = at(y.value); return { transform: [{ translateY: k * height * 0.1 + (1 - come.value) * height * 0.24 }, { scale: 1 - Math.abs(k) * 0.16 - (1 - come.value) * 0.12 }] }; });
  const sides = useAnimatedStyle(() => { const k = Math.min(1, Math.abs(at(y.value)) * 1.5 + (1 - come.value)); return { opacity: 1 - k * 0.6, transform: [{ scale: 1 + k * 0.5 }, { translateY: at(y.value) * -60 }] }; });
  const size = Math.min(128, width * 0.29, height * 0.16);
  const LEDGE = 168;
  const see = (x: Product) => router.push(`/product/${x.id}`);
  return (
    <View style={{ width, height, overflow: 'hidden', backgroundColor: world.bg, scrollSnapAlign: 'start' } as object}>
      {cut ? <Backdrop world={world} size={height * 1.7} top={height * 0.46} />
        : <><Photo path={photosOf(p)[0]} style={StyleSheet.absoluteFill} contentPosition="top" /><LinearGradient colors={[`${world.bg}CC`, `${world.bg}00`]} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '45%' }} /></>}
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: top + 94, left: 0, right: 0 }, title]}><PosterTitle text={p.name} world={world} width={width} max={Math.min(height * 0.225, 200)} /></Animated.View>
      <Animated.View style={[{ position: 'absolute', left: -width * 0.05, right: -width * 0.05, bottom: LEDGE - 14, height: Math.min(height * 0.6, height - LEDGE - top - 74) }, star]}>
        <Press depth={0.98} accessibilityRole="link" accessibilityLabel={`${p.name}، ${money(p.price)}`} onPress={() => see(p)} style={{ flex: 1 }}>
          {cut ? <Photo path={cut} contentFit="contain" contentPosition="bottom" priority={i ? 'normal' : 'high'} style={{ flex: 1, backgroundColor: 'transparent' }} /> : <View style={{ flex: 1 }} />}
        </Press>
      </Animated.View>
      <Animated.View pointerEvents="box-none" style={[StyleSheet.absoluteFill, sides]}>
        {extras.map((x, n) => { const { tilt, ...pos } = SPOTS[n]; return <View key={x.id} style={{ position: 'absolute', ...pos }}><Sticker p={x} world={world} size={size} tilt={tilt} wait={n * 420} onPress={() => see(x)} /></View>; })}
      </Animated.View>
      <Ledge world={world} width={width}>
        <View style={{ height: LEDGE - 40, paddingHorizontal: 20, gap: 10, paddingBottom: 16, justifyContent: 'flex-end' }}>
          <View><Txt v="heading" numberOfLines={1} color="#FFF" style={{ textAlign: 'center' }}>{p.name}</Txt>
            {extras.length ? <Txt numberOfLines={1} color={world.glow} style={{ textAlign: 'center' }}>مع {extras.map((x) => x.name.split(' ')[0]).join(' و')}</Txt> : null}</View>
          <Press accessibilityRole="button" onPress={look.go} style={{ minHeight: 58, borderRadius: 29, backgroundColor: world.pop, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24 }}>
            <Txt color={world.deep} style={{ fontFamily: font.bold, fontSize: 17 }}>{extras.length ? 'خدي الطلّة كاملة' : 'ضيفيها للسلة'}</Txt>
            <Txt color={world.deep} style={{ fontFamily: font.bold, fontSize: 17 }}>{money(total)}</Txt>
          </Press>
        </View>
      </Ledge>
      {look.sheet}
    </View>
  );
}

/** Where you are among the looks. */
export function Dots({ n, y, height }: { n: number; y: SharedValue<number>; height: number }) {
  const hide = useAnimatedStyle(() => ({ opacity: interpolate(y.value, [(n - 1) * height, (n - 0.7) * height], [1, 0], 'clamp') }));
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', right: 8, top: height * 0.38, gap: 6 }, hide]}>{Array.from({ length: n }, (_, i) => <Dot key={i} i={i} y={y} height={height} />)}</Animated.View>;
}
function Dot({ i, y, height }: { i: number; y: SharedValue<number>; height: number }) {
  const a = useAnimatedStyle(() => ({ height: interpolate(Math.abs(y.value / height - i), [0, 1], [22, 7], 'clamp'), opacity: interpolate(Math.abs(y.value / height - i), [0, 1], [1, 0.6], 'clamp') }));
  return <Animated.View style={[{ width: 7, borderRadius: 4, backgroundColor: c.paper }, a]} />;
}
