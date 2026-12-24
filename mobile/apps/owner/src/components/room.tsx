import type { ReactNode } from 'react';
import { View } from 'react-native';
import { Image } from 'expo-image';
import { c } from '@remai/core';

/** The store's dark room behind a page, as in the customers' app. */
export function Room({ children }: { children: ReactNode }) {
  return (
    <View style={{ flex: 1, backgroundColor: c.tissue }}>
      <Image source={require('../../assets/room.webp')} contentFit="cover" contentPosition="top" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
      {children}
    </View>
  );
}
