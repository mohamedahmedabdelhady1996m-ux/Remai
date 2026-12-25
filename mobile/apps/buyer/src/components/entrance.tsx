import { useEffect } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Mark, tr } from '@remai/core';
import Animated, { Easing, interpolate, runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from '@remai/core/src/anim';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const FOLDS = ['#E8B1B9', '#F8DCDB', '#F2C6CA', '#FBE6E3', '#EDBCC2', '#F8DCDB', '#E8B1B9'] as const;

/** The installed app's entrance: the logo in ink on powder satin, then the satin opens. The web one is in entrance.web.tsx. */
export function Entrance({ onOpen, onGone }: { onOpen: () => void; onGone: () => void }) {
  const { width: w, height: h } = useWindowDimensions();
  const { top } = useSafeAreaInsets();
  const still = useReducedMotion();
  const lit = useSharedValue(0), open = useSharedValue(0);
  useEffect(() => {
    if (still) { onOpen(); onGone(); return; }
    lit.value = withTiming(1, { duration: 1100, easing: Easing.out(Easing.cubic) });
    open.value = withDelay(1500, withTiming(1, { duration: 950, easing: Easing.bezier(0.7, 0, 0.2, 1) }, (ok) => { if (ok) runOnJS(onGone)(); }));
    const t = setTimeout(onOpen, 1500);
    return () => clearTimeout(t);
  }, []);
  const left = useAnimatedStyle(() => ({ transform: [{ translateX: -open.value * w * 0.56 }, { scaleX: 1 - open.value * 0.3 }] }));
  const right = useAnimatedStyle(() => ({ transform: [{ translateX: open.value * w * 0.56 }, { scaleX: 1 - open.value * 0.3 }] }));
  const dark = useAnimatedStyle(() => ({ opacity: (1 - lit.value) * (1 - open.value) }));
  const logo = useAnimatedStyle(() => ({ opacity: interpolate(open.value, [0, 0.9, 1], [1, 1, 0]), transform: [{ translateY: interpolate(open.value, [0, 1], [0, top + 43 - h * 0.43]) }, { scale: interpolate(open.value, [0, 1], [1, 84 / (w * 0.8)]) }] }));
  const half = { position: 'absolute', top: 0, bottom: 0, width: w / 2 + 1 } as const;
  return (
    <View style={[StyleSheet.absoluteFill, { zIndex: 50 }]} accessibilityLabel={tr('ريماي', 'Remai')}>
      <Animated.View style={[half, { left: 0 }, left]}><LinearGradient colors={FOLDS} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1 }} /></Animated.View>
      <Animated.View style={[half, { right: 0 }, right]}><LinearGradient colors={FOLDS} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1 }} /></Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#F2C6CA' }, dark]} />
      <Animated.View style={[{ position: 'absolute', left: w * 0.1, top: h * 0.43 - w * 0.3, width: w * 0.8, height: w * 0.6 }, logo]}><Mark width={w * 0.8} /></Animated.View>
    </View>
  );
}
