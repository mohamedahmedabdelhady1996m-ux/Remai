import type { ReactNode } from 'react';
import { View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { c } from '@remai/core';

/** Powder that fades to ivory, behind the pages that have no photograph of their own. */
export function Room({ children }: { children: ReactNode }) {
  return (
    <View style={{ flex: 1, backgroundColor: c.tissue }}>
      <LinearGradient pointerEvents="none" colors={['#F6D9DA', '#FAE9E7', c.tissue]} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 420 }} />
      {children}
    </View>
  );
}
