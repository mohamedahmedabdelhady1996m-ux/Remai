import { Pressable, View } from 'react-native';
import { Heart } from '@remai/core/src/icons';
import { Photo, Pop, Press, Txt, c, font, money, num, tick, type Product } from '@remai/core';
import { useBag } from '../lib/bag';
import { openProduct } from '../lib/morph';

const PHOTO = { dataSet: { photo: '' } } as object; // what grows into the product page

export const inStock = (p: Product) => p.product_variants.some((v) => v.active && v.stock > 0);
export const saving = (p: Product) => (p.compare_at_price ? Math.round((1 - p.price / p.compare_at_price) * 100) : 0);

export function Price({ p, big, light }: { p: Product; big?: boolean; light?: boolean }) {
  const now = light ? c.goldLight : p.compare_at_price ? c.velvet : c.ink;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
      <Txt style={big ? { fontFamily: font.title, fontSize: 22, lineHeight: 34 } : undefined} color={now}>{money(p.price)}</Txt>
      {p.compare_at_price ? <Txt v="small" color={light ? '#D8C9C4' : c.muted} style={{ textDecorationLine: 'line-through', fontSize: big ? 16 : 13 }}>{num(p.compare_at_price)}</Txt> : null}
    </View>
  );
}

export function LikeButton({ id, size = 38, dark }: { id: string; size?: number; dark?: boolean }) {
  const liked = useBag((s) => s.liked.includes(id));
  const like = useBag((s) => s.like);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={liked ? 'شيليها من المفضلة' : 'ضيفيها للمفضلة'} accessibilityState={{ selected: liked }} hitSlop={6} onPress={() => { tick(); like(id); }}
      style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', }}>
      <Pop beat={liked}><Heart size={size * 0.5} color={liked ? c.rose : dark ? c.ink : '#FFF'} fill={liked ? c.rose : dark ? 'none' : 'rgba(40,10,20,0.18)'} strokeWidth={1.8} /></Pop>
    </Pressable>
  );
}

export function ProductCard({ p, width, tall }: { p: Product; width: number; tall?: boolean }) {
  const off = saving(p);
  const gone = !inStock(p);
  const height = Math.round(width * (tall ? 1.5 : 1.34));
  return (
    <View style={{ width }}>
      <Press accessibilityRole="link" accessibilityLabel={`${p.name}، ${money(p.price)}${gone ? '، خلصت' : ''}`} onPress={(e) => openProduct(p.id, e.currentTarget)} style={{ gap: 8 }}>
        <View {...PHOTO} style={{ borderRadius: 4, overflow: 'hidden', width, height, backgroundColor: c.line }}>
          <Photo path={p.images[0]} small={width < 200} style={{ width, height, opacity: gone ? 0.5 : 1 }} recyclingKey={p.id} />
          {gone || off > 0 ? (
            <View style={{ position: 'absolute', bottom: 10, right: 10, backgroundColor: gone ? c.box : c.velvet, borderRadius: 3, paddingHorizontal: 9, paddingVertical: 2 }}>
              <Txt v="small" color="#FFF" style={{ fontFamily: font.body, fontSize: 12 }}>{gone ? 'خلصت' : `وفّري ${off}%`}</Txt>
            </View>
          ) : null}
        </View>
        <View style={{ paddingHorizontal: 2 }}><Txt numberOfLines={1}>{p.name}</Txt><Price p={p} /></View>
      </Press>
      <View style={{ position: 'absolute', top: 10, left: 10 }}><LikeButton id={p.id} /></View>
    </View>
  );
}
