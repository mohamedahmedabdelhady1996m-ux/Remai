import { useEffect } from 'react';
import { Platform, StyleSheet, View, useWindowDimensions } from 'react-native';
import { router, usePathname } from 'expo-router';
import Animated, { Easing, FadeInUp, FadeOutUp, interpolate, runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { create } from 'zustand';
import { Button, Photo, Txt, c, font, money, tick, type Product } from '@remai/core';

type Added = { p: Product; detail: string; at: number };
const useFly = create<{ fly: Added | null; added: Added | null }>(() => ({ fly: null, added: null }));
let timer: ReturnType<typeof setTimeout>;

/** The photo leaves the page and drops into the bag; then a small card confirms what was added. */
export function flyToBag(p: Product, detail: string) {
  clearTimeout(timer);
  useFly.setState({ fly: { p, detail, at: Date.now() }, added: null });
}
const land = () => {
  const f = useFly.getState().fly;
  tick();
  useFly.setState({ fly: null, added: f });
  timer = setTimeout(() => useFly.setState({ added: null }), 3600);
};
const close = () => { clearTimeout(timer); useFly.setState({ added: null }); };

export function FlyLayer() {
  const { fly, added } = useFly();
  const { top } = useSafeAreaInsets();
  const path = usePathname();
  useEffect(close, [path]); // it belongs to the page it was added on
  return (
    <View pointerEvents="box-none" style={[StyleSheet.absoluteFill, { zIndex: 20 }]}>
      {fly ? <Flying key={fly.at} a={fly} /> : null}
      {added ? (
        <Animated.View entering={FadeInUp.duration(260)} exiting={FadeOutUp.duration(180)} accessibilityLiveRegion="polite"
          style={{ position: 'absolute', top: top + 60, left: 12, right: 12, backgroundColor: c.paper, borderRadius: 20, padding: 12, gap: 12, boxShadow: '0 16px 44px rgba(29,18,20,0.28)' }}>
          <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
            <Photo path={added.p.images[0]} small style={{ width: 54, height: 70, borderRadius: 12 }} />
            <View style={{ flex: 1 }}>
              <Txt v="small" color={c.green} style={{ fontFamily: font.bold }}>اتضافت للسلة</Txt>
              <Txt v="strong" numberOfLines={1}>{added.p.name}</Txt>
              <Txt v="small">{[added.detail, money(added.p.price)].filter(Boolean).join('، ')}</Txt>
            </View>
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Button title="روحي للسلة" style={{ flex: 1, minHeight: 46 }} onPress={() => { close(); router.navigate('/bag'); }} />
            <Button kind="outline" title="كمّلي فُرجة" style={{ flex: 1, minHeight: 46 }} onPress={close} />
          </View>
        </Animated.View>
      ) : null}
    </View>
  );
}

function Flying({ a }: { a: Added }) {
  const win = useWindowDimensions();
  const { top } = useSafeAreaInsets();
  const still = useReducedMotion();
  const w = Platform.OS === 'web' ? Math.min(win.width, 560) : win.width;
  const k = useSharedValue(0);
  useEffect(() => { k.value = withTiming(1, { duration: still ? 1 : 680, easing: Easing.bezier(0.5, 0, 0.3, 1) }, (ok) => { if (ok) runOnJS(land)(); }); }, [k, still]);
  // The bag button sits at the far left of the top bar, which is the end of the line in Arabic.
  const st = useAnimatedStyle(() => ({
    left: interpolate(k.value, [0, 1], [w / 2 - 95, 14]),
    top: interpolate(k.value, [0, 0.45, 1], [220, 90, top + 14]),
    width: interpolate(k.value, [0, 1], [190, 20]), height: interpolate(k.value, [0, 1], [250, 26]),
    borderRadius: interpolate(k.value, [0, 1], [24, 12]), opacity: interpolate(k.value, [0, 0.85, 1], [1, 1, 0.2]),
    transform: [{ rotate: `${interpolate(k.value, [0, 1], [0, -16])}deg` }],
  }));
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', overflow: 'hidden', borderWidth: 2, borderColor: c.goldLight }, st]}><Photo path={a.p.images[0]} small style={{ width: '100%', height: '100%' }} /></Animated.View>;
}
