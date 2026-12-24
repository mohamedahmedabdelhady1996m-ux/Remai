import { useEffect } from 'react';
import { Platform, StyleSheet, View, useWindowDimensions } from 'react-native';
import { router, usePathname } from 'expo-router';
import Animated, { Easing, FadeInUp, FadeOutUp, interpolate, runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { create } from 'zustand';
import { Button, Txt, c, font, money, tick, type Product } from '@remai/core';
import { worldOf } from '../lib/world';
import { Piece } from './stage';

type Added = { list: Product[]; detail: string; at: number };
const useFly = create<{ fly: Added | null; added: Added | null }>(() => ({ fly: null, added: null }));
let timer: ReturnType<typeof setTimeout>;

/** The pieces leave the page and drop into the bag one after the other; then a small card confirms what was added. */
export function flyToBag(list: Product[], detail: string) {
  clearTimeout(timer);
  useFly.setState({ fly: { list, detail, at: Date.now() }, added: null });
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
      {fly ? fly.list.map((p, i) => <Flying key={`${fly.at}${p.id}`} p={p} i={i} last={i === fly.list.length - 1} />) : null}
      {added ? (
        <Animated.View entering={FadeInUp.duration(260)} exiting={FadeOutUp.duration(180)} accessibilityLiveRegion="polite"
          style={{ position: 'absolute', top: top + 60, left: 12, right: 12, backgroundColor: c.paper, borderRadius: 20, padding: 12, gap: 12, boxShadow: '0 16px 44px rgba(29,18,20,0.28)' }}>
          <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
            {added.list.slice(0, 3).map((p, i) => <View key={p.id} style={{ width: 58, height: 70, borderRadius: 18, borderWidth: 2, borderColor: c.paper, marginRight: i ? -44 : 0, backgroundColor: worldOf(p).bg, alignItems: 'center', justifyContent: 'center' }}><Piece p={p} w={50} h={60} /></View>)}
            <View style={{ flex: 1 }}>
              <Txt v="small" color={c.green} style={{ fontFamily: font.bold }}>اتضافت للسلة</Txt>
              <Txt v="strong" numberOfLines={1}>{added.list.length > 1 ? 'الطلّة كلها بقت عندك' : added.list[0].name}</Txt>
              <Txt v="small">{[added.detail, money(added.list.reduce((n, p) => n + p.price, 0))].filter(Boolean).join('، ')}</Txt>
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

function Flying({ p, i, last }: { p: Product; i: number; last: boolean }) {
  const win = useWindowDimensions();
  const { top } = useSafeAreaInsets();
  const still = useReducedMotion();
  const w = Platform.OS === 'web' ? Math.min(win.width, 560) : win.width;
  const k = useSharedValue(0);
  useEffect(() => { k.value = withDelay(still ? 0 : i * 130, withTiming(1, { duration: still ? 1 : 720, easing: Easing.bezier(0.5, 0, 0.3, 1) }, (ok) => { if (ok && last) runOnJS(land)(); })); }, [k, still, i, last]);
  // The bag button sits at the far left of the top bar, which is the end of the line in Arabic.
  const st = useAnimatedStyle(() => ({
    left: interpolate(k.value, [0, 1], [w / 2 - 85, 34 - 85]), top: interpolate(k.value, [0, 0.45, 1], [250, 130, top + 30 - 105]),
    opacity: interpolate(k.value, [0, 0.12, 0.88, 1], [0, 1, 1, 0]),
    transform: [{ scale: interpolate(k.value, [0, 0.2, 1], [0.7, 1.05, 0.12]) }, { rotate: `${interpolate(k.value, [0, 1], [0, i % 2 ? 24 : -24])}deg` }],
  }));
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', width: 170, height: 210, alignItems: 'center' }, st]}><Piece p={p} w={170} h={210} /></Animated.View>;
}
