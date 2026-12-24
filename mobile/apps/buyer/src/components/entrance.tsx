import { useEffect } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { Easing, interpolate, runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const FOLDS = ['#5E0523', '#C70F4B', '#8E0A35', '#E11D5C', '#7B082D', '#C70F4B', '#5E0523'] as const;

/** The installed app's entrance: the gold logo lights up on the velvet, then the curtain opens. The web one is in entrance.web.tsx. */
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
  const logo = useAnimatedStyle(() => ({ opacity: lit.value * interpolate(open.value, [0, 0.9, 1], [1, 1, 0]), transform: [{ translateY: interpolate(open.value, [0, 1], [0, top + 43 - h * 0.43]) }, { scale: interpolate(open.value, [0, 1], [0.92 + lit.value * 0.08, 84 / (w * 0.8)]) }] }));
  const half = { position: 'absolute', top: 0, bottom: 0, width: w / 2 + 1 } as const;
  return (
    <View style={[StyleSheet.absoluteFill, { zIndex: 50 }]} accessibilityLabel="ريماي">
      <Animated.View style={[half, { left: 0 }, left]}><LinearGradient colors={FOLDS} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1 }} /></Animated.View>
      <Animated.View style={[half, { right: 0 }, right]}><LinearGradient colors={FOLDS} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1 }} /></Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#12020A' }, dark]} />
      <Animated.View style={[{ position: 'absolute', left: w * 0.1, top: h * 0.43 - w * 0.3, width: w * 0.8, height: w * 0.6 }, logo]}><Image source={require('../../assets/mark.webp')} contentFit="contain" style={{ flex: 1 }} /></Animated.View>
    </View>
  );
}
