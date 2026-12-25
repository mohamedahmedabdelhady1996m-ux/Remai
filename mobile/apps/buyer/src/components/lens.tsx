import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withSequence, withTiming } from '@remai/core/src/anim';
import { Photo, c, tr } from '@remai/core';

const D = 176, ZOOM = 2.3;

/** A magnifying glass over the photo: it glides across the fabric once, then follows the finger. */
export function Lens({ path, w, h, start }: { path: string; w: number; h: number; start: number }) {
  const x = useSharedValue(w * 0.62), y = useSharedValue(h * start), k = useSharedValue(0);
  useEffect(() => {
    k.value = withTiming(1, { duration: 260, easing: Easing.out(Easing.back(1.6)) });
    x.value = withDelay(300, withSequence(withTiming(w * 0.44, { duration: 900 }), withTiming(w * 0.5, { duration: 700 })));
    y.value = withDelay(300, withTiming(h * (start + 0.16), { duration: 1500 }));
  }, [h, k, start, w, x, y]);
  const glass = useAnimatedStyle(() => ({ transform: [{ translateX: x.value - D / 2 }, { translateY: y.value - D / 2 }, { scale: k.value }] }));
  const inner = useAnimatedStyle(() => ({ transform: [{ translateX: D / 2 - x.value * ZOOM }, { translateY: D / 2 - y.value * ZOOM }] }));
  const move = (e: { nativeEvent: { locationX: number; locationY: number } }) => {
    // The lens sits a little above the finger so the finger never hides it.
    x.value = Math.max(20, Math.min(w - 20, e.nativeEvent.locationX)); y.value = Math.max(20, Math.min(h - 20, e.nativeEvent.locationY - 64));
  };
  return (
    <View style={{ position: 'absolute', left: 0, top: 0, width: w, height: h, touchAction: 'none' } as object} onStartShouldSetResponder={() => true} onMoveShouldSetResponder={() => true} onResponderTerminationRequest={() => false} onResponderGrant={move} onResponderMove={move} accessibilityLabel={tr('عدسة تكبير', 'Magnifier')}>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 0, width: D, height: D, borderRadius: D / 2, overflow: 'hidden', borderWidth: 3, borderColor: '#FFF', backgroundColor: c.line, boxShadow: `0 14px 34px rgba(80,20,40,.3)` }, glass]}>
        <Animated.View style={[{ position: 'absolute', left: -3, top: -3, width: w * ZOOM, height: h * ZOOM, transformOrigin: 'left top' }, inner]}><Photo path={path} contentPosition="top" style={{ width: w * ZOOM, height: h * ZOOM, backgroundColor: 'transparent' }} /></Animated.View>
      </Animated.View>
    </View>
  );
}
