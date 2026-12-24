import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Heart } from '@remai/core/src/icons';
import { Photo, Pop, Press, Txt, c, font, money, num, tick, type Product } from '@remai/core';
import { useBag } from '../lib/bag';
import { cutOf, worldOf } from '../lib/world';

export const inStock = (p: Product) => p.product_variants.some((v) => v.active && v.stock > 0);
export const saving = (p: Product) => (p.compare_at_price ? Math.round((1 - p.price / p.compare_at_price) * 100) : 0);

export function Price({ p, big, light }: { p: Product; big?: boolean; light?: boolean }) {
  const now = light ? c.goldLight : p.compare_at_price ? c.velvet : c.ink;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
      <Txt v={big ? 'number' : 'strong'} color={now}>{money(p.price)}</Txt>
      {p.compare_at_price ? <Txt v="small" color={light ? '#D8C9C4' : c.muted} style={{ textDecorationLine: 'line-through', fontSize: big ? 16 : 13 }}>{num(p.compare_at_price)}</Txt> : null}
    </View>
  );
}

export function LikeButton({ id, size = 38 }: { id: string; size?: number }) {
  const liked = useBag((s) => s.liked.includes(id));
  const like = useBag((s) => s.like);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={liked ? 'شيليها من المفضلة' : 'ضيفيها للمفضلة'} accessibilityState={{ selected: liked }} hitSlop={6} onPress={() => { tick(); like(id); }}
      style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.92)' }}>
      <Pop beat={liked}><Heart size={size * 0.5} color={liked ? c.rose : c.ink} fill={liked ? c.rose : 'none'} strokeWidth={1.8} /></Pop>
    </Pressable>
  );
}

export function ProductCard({ p, width, tall }: { p: Product; width: number; tall?: boolean }) {
  const off = saving(p);
  const gone = !inStock(p);
  const cut = cutOf(p), world = worldOf(p), height = Math.round(width * (tall ? 1.5 : 1.34));
  return (
    <View style={{ width }}>
      <Press accessibilityRole="link" accessibilityLabel={`${p.name}، ${money(p.price)}${gone ? '، خلصت' : ''}`} onPress={() => router.push(`/product/${p.id}`)} style={{ gap: 8 }}>
        <View style={{ borderRadius: 28, overflow: 'hidden', width, height, backgroundColor: cut ? world.bg : c.line }}>
          {cut ? (
            <>
              <View style={{ position: 'absolute', width: width * 0.96, height: width * 0.96, borderRadius: width, backgroundColor: world.glow, left: width * 0.02, top: height * 0.2 }} />
              <Photo path={cut} small contentFit="contain" contentPosition="bottom" recyclingKey={p.id} style={{ position: 'absolute', left: 8, right: 8, top: 18, bottom: height * 0.06, backgroundColor: 'transparent', opacity: gone ? 0.5 : 1 }} />
            </>
          ) : <Photo path={p.images[0]} small style={{ width, height, opacity: gone ? 0.5 : 1 }} recyclingKey={p.id} />}
          {gone || off > 0 ? (
            <View style={{ position: 'absolute', bottom: 10, right: 10, backgroundColor: gone ? c.box : c.velvet, borderRadius: 20, paddingHorizontal: 11, paddingVertical: 2 }}>
              <Txt v="small" color="#FFF" style={{ fontFamily: font.bold }}>{gone ? 'خلصت' : `وفّري ${off}%`}</Txt>
            </View>
          ) : null}
        </View>
        <View style={{ paddingHorizontal: 4 }}><Txt numberOfLines={1} style={{ fontFamily: font.medium }}>{p.name}</Txt><Price p={p} /></View>
      </Press>
      <View style={{ position: 'absolute', top: 10, left: 10 }}><LikeButton id={p.id} /></View>
    </View>
  );
}
