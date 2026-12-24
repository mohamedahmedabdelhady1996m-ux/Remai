import { useEffect, useRef } from 'react';
import { FlatList, Pressable, View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';

export type Sheet = { uri: string; silk: string };
/** The installed app turns full-screen photographs page by page. The web version (silk.web.tsx) makes each one a sheet of cloth. */
export function Silk({ sheets, at, onAt, onPull, onTap, onReady }: { sheets: Sheet[]; at: number; onAt: (i: number) => void; onPull: (k: number) => void; onTap: (i: number) => void; peek?: boolean; onReady?: () => void; jump?: { to: number }; alive?: boolean; frame?: { left: number; w: number } }) {
  const { width, height } = useWindowDimensions();
  const list = useRef<FlatList<Sheet | null>>(null);
  const seen = useRef(at);
  useEffect(() => { if (seen.current !== at) { seen.current = at; list.current?.scrollToIndex({ index: at, animated: true }); } }, [at]);
  useEffect(() => { onReady?.(); }, []);
  if (at >= sheets.length) return null;
  return (
    <FlatList ref={list} data={[...sheets, null]} keyExtractor={(_, i) => String(i)} pagingEnabled showsVerticalScrollIndicator={false} initialScrollIndex={at} getItemLayout={(_, i) => ({ length: height, offset: height * i, index: i })}
      style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} scrollEventThrottle={16}
      onScroll={(e) => { const k = e.nativeEvent.contentOffset.y / height; onPull(Math.abs(k - Math.round(k)) * 2); }}
      onMomentumScrollEnd={(e) => { seen.current = Math.round(e.nativeEvent.contentOffset.y / height); onPull(0); onAt(seen.current); }}
      renderItem={({ item, index }) => (item ? <Pressable onPress={() => onTap(index)}><Image source={{ uri: item.uri }} contentFit="cover" style={{ width, height }} /></Pressable> : <View style={{ height }} />)} />
  );
}
