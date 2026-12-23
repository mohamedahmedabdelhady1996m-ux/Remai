import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Photo, Txt, c, money, num, type Product } from '@remai/core';

export const inStock = (p: Product) => p.product_variants.some((v) => v.active && v.stock > 0);

export function Price({ p, big }: { p: Product; big?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
      <Txt v={big ? 'number' : 'strong'} color={p.compare_at_price ? c.rose : c.ink}>{money(p.price)}</Txt>
      {p.compare_at_price ? <Txt v="small" style={{ textDecorationLine: 'line-through', fontSize: big ? 16 : 13 }}>{num(p.compare_at_price)}</Txt> : null}
    </View>
  );
}

export function ProductCard({ p, width }: { p: Product; width: number }) {
  const off = p.compare_at_price ? Math.round((1 - p.price / p.compare_at_price) * 100) : 0;
  const gone = !inStock(p);
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={`${p.name}، ${money(p.price)}${gone ? '، خلصت' : ''}`} onPress={() => router.push(`/product/${p.id}`)}
      style={({ pressed }) => ({ width, gap: 6, opacity: pressed ? 0.8 : 1 })}>
      <View>
        <Photo path={p.images[0]} small style={{ width, height: Math.round(width * 1.3), borderRadius: 14, opacity: gone ? 0.55 : 1 }} recyclingKey={p.id} />
        {gone || off > 0 ? (
          <View style={{ position: 'absolute', bottom: 0, start: 0, backgroundColor: gone ? c.box : c.rose, borderTopEndRadius: 12, borderBottomStartRadius: 14, paddingHorizontal: 12, paddingVertical: 3 }}>
            <Txt v="small" color="#FFF">{gone ? 'خلصت' : `وفّري ${off}%`}</Txt>
          </View>
        ) : null}
      </View>
      <View style={{ paddingHorizontal: 2 }}>
        <Txt numberOfLines={1}>{p.name}</Txt>
        <Price p={p} />
      </View>
    </Pressable>
  );
}
