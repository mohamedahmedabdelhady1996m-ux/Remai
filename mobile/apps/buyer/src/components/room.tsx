import type { ReactNode } from 'react';
import { View } from 'react-native';
import { Image } from 'expo-image';
import { c } from '@remai/core';
import { useWide } from '../lib/wide';

/** The dark room of the entrance, very quiet, behind the pages that have no photograph of their own. */
export function Room({ children }: { children: ReactNode }) {
  const { wide } = useWide();
  return (
    <View style={{ flex: 1, backgroundColor: c.tissue }}>
      <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, overflow: 'hidden' }}>
        <Image source={wide ? require('../../assets/room-wide.webp') : require('../../assets/room.webp')} contentFit="cover" contentPosition={wide ? 'center' : 'top'} style={{ width: '100%', height: '100%' }} />
      </View>
      {children}
    </View>
  );
}
