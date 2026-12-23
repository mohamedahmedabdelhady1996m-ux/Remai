import { useEffect, useRef, useState } from 'react';
import { PanResponder, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { Easing, FadeIn, FadeInDown, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Search } from '@remai/core/src/icons';
import { Button, Drift, IconButton, Photo, Txt, c, satin, type Product } from '@remai/core';
import { Price } from './product-card';

const HOLD = 5600;

/** Full-screen cover: the campaign photo, then the pieces the store owner marked as picks. */
export function Cover({ picks, shop }: { picks: Product[]; shop: () => void }) {
  const win = useWindowDimensions();
  const { top } = useSafeAreaInsets();
  const slides = [null, ...picks.filter((p) => p.images.length).slice(0, 3)];
  const [at, setAt] = useState(0);
  const i = at % slides.length;
  const p = slides[i];
  const height = Math.max(520, Math.min(win.height * 0.84, 780));
  useEffect(() => { const t = setTimeout(() => setAt((n) => n + 1), HOLD); return () => clearTimeout(t); }, [at]);
  const count = useRef(slides.length); count.current = slides.length;
  const swipe = useRef(PanResponder.create({
    onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) > 18 && Math.abs(g.dx) > Math.abs(g.dy) * 1.6,
    onPanResponderRelease: (_e, g) => { if (Math.abs(g.dx) > 40) setAt((n) => (n + (g.dx > 0 ? 1 : count.current - 1))); },
  })).current;

  return (
    <View style={{ height, backgroundColor: c.box, overflow: 'hidden' }} {...swipe.panHandlers}>
      <Animated.View key={at} entering={FadeIn.duration(900)} style={StyleSheet.absoluteFill}>
        <Drift on>
          {p ? <Photo path={p.images[0]} style={StyleSheet.absoluteFill} contentPosition="top" /> : <Image source={require('../../assets/campaign.jpg')} contentFit="cover" contentPosition="top" priority="high" style={StyleSheet.absoluteFill} />}
        </Drift>
      </Animated.View>
      <LinearGradient pointerEvents="none" colors={['rgba(0,0,0,0.6)', 'rgba(0,0,0,0)']} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 150 }} />
      <LinearGradient pointerEvents="none" colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.72)', '#000']} locations={[0, 0.55, 1]} style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: height * 0.56 }} />
      <View style={{ position: 'absolute', top: top + 10, left: 8, right: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Image source={require('../../assets/word.png')} accessibilityLabel="ريماي" style={{ width: 112, height: 30 }} contentFit="contain" />
        <IconButton icon={Search} label="دوّري" color="#FFF" size={24} onPress={() => router.navigate('/shop')} />
      </View>
      <View style={{ position: 'absolute', bottom: 26, left: 22, right: 22, gap: 18 }}>
        <Animated.View key={at} entering={FadeInDown.duration(620).delay(180)} style={{ gap: 4 }}>
          {p ? <><Txt v="hero" numberOfLines={2} style={{ fontSize: 36, lineHeight: 54 }}>{p.name}</Txt><Price p={p} big light /></>
            : <><Txt v="hero">كل حتة هدية ليكي</Txt><Txt color="#E9D9D4" style={{ fontSize: 16, lineHeight: 26 }}>فساتين وعبايات وإكسسوارات بتوصلك لحد البيت، وتدفعي لما تستلمي.</Txt></>}
        </Animated.View>
        <Button kind="gold" title={p ? 'شوفيها' : 'افتحي المتجر'} style={{ borderRadius: 28 }} onPress={() => (p ? router.push(`/product/${p.id}`) : shop())} />
        <View style={{ flexDirection: 'row', gap: 6 }} accessible={false}>{slides.map((_, n) => <Thread key={n} state={n < i ? 'done' : n === i ? 'on' : 'off'} beat={at} />)}</View>
      </View>
    </View>
  );
}

function Thread({ state, beat }: { state: 'done' | 'on' | 'off'; beat: number }) {
  const k = useSharedValue(0);
  useEffect(() => { k.value = state === 'done' ? 1 : 0; if (state === 'on') k.value = withTiming(1, { duration: HOLD, easing: Easing.linear }); }, [state, beat, k]);
  const a = useAnimatedStyle(() => ({ width: `${k.value * 100}%` }));
  return <View style={{ flex: 1, height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.25)', overflow: 'hidden' }}><Animated.View style={[{ height: 3 }, a]}><LinearGradient colors={satin} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1 }} /></Animated.View></View>;
}
