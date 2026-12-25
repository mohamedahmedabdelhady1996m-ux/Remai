import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedProps, useReducedMotion, useSharedValue, withDelay, withTiming } from './anim';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { EN, tr } from './lang';
import { c, font } from './theme';
import { Txt } from './ui';
import type { OrderStatus } from './types';

const STEPS: OrderStatus[] = ['new', 'confirmed', 'shipped', 'delivered'];
const NAMES = tr(['استلمنا طلبك', 'بنجهّزه', 'مع المندوب', 'وصلك'], ['Received', 'Preparing', 'On its way', 'Delivered']);
const STOPS = [6, 104, 202, 300]; // where each step sits along the ribbon

const APath = Animated.createAnimatedComponent(Path);

/** The bow from the logo. */
function Bow({ tied }: { tied: boolean }) {
  const p = tied ? { fill: 'url(#gold)' } : { fill: 'none', stroke: c.gold, strokeWidth: 1.4, strokeOpacity: 0.55 };
  return <>
    <Path {...p} d="M300 24C288 8 270 6 270 18c0 12 18 14 30 6z" />
    <Path {...p} d="M300 24c12-16 30-18 30-6 0 12-18 14-30 6z" />
    <Path {...p} d="M299 25c-4 9-11 15-20 19l9 1 2 8c6-7 10-16 11-27z" />
    <Path {...p} d="M301 25c4 9 11 15 20 19l-9 1-2 8c-6-7-10-16-11-27z" />
    <Path {...p} d="M295 24a5 5 0 1 0 10 0 5 5 0 1 0-10 0z" />
  </>;
}

/** An order as a ribbon: it unrolls with each step and is tied into the bow on delivery. */
export function RibbonProgress({ status }: { status: OrderStatus }) {
  const at = STEPS.indexOf(status);
  const still = useReducedMotion();
  const run = useSharedValue(0);
  useEffect(() => { run.value = still ? at : withDelay(250, withTiming(at, { duration: 700 + at * 260, easing: Easing.inOut(Easing.cubic) })); }, [at, run, still]);
  const drawn = useAnimatedProps(() => ({ strokeDashoffset: 330 - Math.max(run.value * 105, 1) }));
  if (at < 0) return null;
  const wave = 'M6 24C40 12 70 12 104 24S168 36 202 24 266 12 300 24';
  return (
    <View accessible accessibilityLabel={`${tr('حالة الطلب', 'Order status')}: ${NAMES[at]}`} style={{ gap: 2 }}>
      {/* Drawn left to right, and mirrored for Arabic so it unrolls in reading direction. */}
      <View style={{ transform: EN ? [] : [{ scaleX: -1 }] }}>
        <Svg width="100%" height={58} viewBox="-26 0 358 58">
          <Defs><LinearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor={c.goldLight} /><Stop offset="0.5" stopColor={c.gold} /><Stop offset="1" stopColor="#B4425F" /></LinearGradient></Defs>
          <Path d={wave} stroke={c.line} strokeWidth={3} fill="none" strokeLinecap="round" />
          <APath animatedProps={drawn} d={wave} stroke={c.gold} strokeWidth={7} fill="none" strokeLinecap="round" strokeDasharray="330 900" />
          {STOPS.slice(0, 3).map((x, i) => (
            <Path key={x} d={`M${x - 6} 24a6 6 0 1 0 12 0 6 6 0 1 0-12 0z`} fill={i <= at ? c.box : c.paper} stroke={i <= at ? c.gold : c.line} strokeWidth={2} />
          ))}
          <Bow tied={at === 3} />
        </Svg>
      </View>
      <View style={{ flexDirection: 'row' }}>
        {NAMES.map((n, i) => (
          <Txt key={n} v="small" color={i === at ? c.ink : c.muted} style={{ flex: 1, fontSize: 12, textAlign: 'center', fontFamily: i === at ? font.bold : font.body }}>{n}</Txt>
        ))}
      </View>
    </View>
  );
}
