import { useEffect } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Photo, Txt, c, photo, tr } from '@remai/core';
import { useWide } from '../lib/wide';
import { Backdrop } from './backdrop';
import { ambient } from '../lib/ambient';
import { useFeatured } from '../lib/data';

/** Nothing here yet: instead of a blank page, one of the store's own photographs and the way to it. */
export function EmptyScene({ name, title, text, pick }: { name: string; title: string; text: string; pick: number }) {
  const { top } = useSafeAreaInsets();
  const looks = useFeatured().data ?? [], p = looks[pick % (looks.length || 1)];
  useEffect(() => { if (p) ambient(photo(p.images[0], true)); }, [p]);
  const { wide, W, left, w } = useWide();
  if (wide) return (
    <View style={{ flex: 1, backgroundColor: c.tissue, overflow: 'hidden' }}>
      {p ? <Backdrop uri={photo(p.images[0], true)} frame={{ left, w }} /> : null}
      {p ? <View {...({ dataSet: { near: '' } } as object)} style={{ position: 'absolute', top: 0, bottom: 0, left, width: w, overflow: 'hidden' }}><Photo path={p.images[0]} contentPosition="top" style={{ width: '100%', height: '100%' }} /></View> : null}
      <View style={{ position: 'absolute', top: top, bottom: 0, left: left + w + W * 0.06, right: '6%', justifyContent: 'center', gap: 14 }}>
        <Txt v="hero" accessibilityRole="header" style={{ fontSize: Math.min(84, W * 0.05), lineHeight: Math.min(84, W * 0.05) * 1.36 }}>{title}</Txt>
        <Txt color={c.ink} style={{ fontSize: 20, lineHeight: 36 }}>{text}</Txt>
        <Button title={tr('اتفرجي على المتجر', 'Browse the shop')} onPress={() => router.navigate('/shop')} style={{ marginTop: 26, alignSelf: 'flex-start', minWidth: 300, minHeight: 60, borderRadius: 30 }} />
      </View>
    </View>
  );
  return (
    <View style={{ flex: 1, backgroundColor: c.tissue, overflow: 'hidden' }}>
      {p ? <View {...({ dataSet: { near: '' } } as object)} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}><Photo path={p.images[0]} contentPosition="top" style={{ width: '100%', height: '100%' }} /></View> : null}
      <LinearGradient colors={['rgba(252,244,242,0.62)', 'rgba(252,244,242,0)']} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 130 }} />
      <LinearGradient colors={['rgba(252,244,242,0)', 'rgba(252,244,242,0.9)']} style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '58%' }} />
      <Txt v="title" accessibilityRole="header" color={c.ink} style={{ marginTop: top + 8, marginHorizontal: 20 }}>{name}</Txt>
      <View style={{ flex: 1, justifyContent: 'flex-end', padding: 24, gap: 6 }}>
        <Txt v="hero">{title}</Txt>
        <Txt color={c.ink} style={{ fontSize: 16, lineHeight: 28 }}>{text}</Txt>
        <Button title={tr('اتفرجي على المتجر', 'Browse the shop')} onPress={() => router.navigate('/shop')} style={{ marginTop: 14 }} />
      </View>
    </View>
  );
}
