import { Pressable, View } from 'react-native';
import { Heart } from '@remai/core/src/icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Photo, Pop, Press, Txt, c, font, money, num, tick, type Product, tr, SEP } from '@remai/core';
import { useBag } from '../lib/bag';
import { openProduct } from '../lib/morph';

const RISE = { dataSet: { photo: '', rise: '' } } as object;
const PHOTO = { dataSet: { photo: '' } } as object; // what grows into the product page

export const inStock = (p: Product) => p.product_variants.some((v) => v.active && v.stock > 0);
export const saving = (p: Product) => (p.compare_at_price ? Math.round((1 - p.price / p.compare_at_price) * 100) : 0);

export function Price({ p, big, light }: { p: Product; big?: boolean; light?: boolean }) {
  const now = light ? c.accent : p.compare_at_price ? c.accent : c.ink;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
      <Txt style={big ? { fontFamily: font.title, fontSize: 22, lineHeight: 34 } : undefined} color={now}>{money(p.price)}</Txt>
      {p.compare_at_price ? <Txt v="small" color={light ? c.ink : c.muted} style={{ textDecorationLine: 'line-through', fontSize: big ? 16 : 13 }}>{num(p.compare_at_price)}</Txt> : null}
    </View>
  );
}

export function LikeButton({ id, size = 38, dark }: { id: string; size?: number; dark?: boolean }) {
  const liked = useBag((s) => s.liked.includes(id));
  const like = useBag((s) => s.like);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={liked ? tr('شيليها من المفضلة', 'Remove from favourites') : tr('ضيفيها للمفضلة', 'Add to favourites')} accessibilityState={{ selected: liked }} hitSlop={6} onPress={() => { tick(); like(id); }}
      style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', }}>
      <Pop beat={liked}><Heart size={size * 0.5} color={liked ? c.rose : dark ? c.ink : c.ink} fill={liked ? c.rose : dark ? 'none' : 'rgba(255,250,248,0.55)'} strokeWidth={1.8} /></Pop>
    </Pressable>
  );
}

/** One piece across the whole page, its name set large over the photograph. */
export function FeatureCard({ p, width, height = Math.round(width * 1.18) }: { p: Product; width: number; height?: number }) {
  const off = saving(p), gone = !inStock(p);
  return (
    <View style={{ width }}>
      <Press depth={0.985} accessibilityRole="link" accessibilityLabel={`${p.name}${SEP}${money(p.price)}${gone ? SEP + tr('خلصت', 'Sold out') : ''}`} onPress={(e) => openProduct(p.id, e.currentTarget)}>
        <View {...PHOTO} style={{ overflow: 'hidden', width, height, backgroundColor: c.line }}>
          <View {...({ dataSet: { drift: '' } } as object)} style={{ position: 'absolute', left: 0, right: 0, top: -height * 0.07, height: height * 1.14 }}>
            <Photo path={p.images[0]} contentPosition="top" style={{ width, height: height * 1.14, opacity: gone ? 0.5 : 1 }} recyclingKey={p.id} />
          </View>
          <LinearGradient colors={['rgba(252,244,242,0)', 'rgba(252,244,242,0.95)']} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: height * 0.46 }} />
          <View style={{ position: 'absolute', left: 20, right: 20, bottom: 18, gap: 2 }}>
            <Txt v="hero" numberOfLines={2} style={width > 580 ? { fontSize: 54, lineHeight: 76, paddingBottom: 12, marginBottom: -8 } : { fontSize: 34, lineHeight: 48, paddingBottom: 7, marginBottom: -5 }}>{p.name}</Txt>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 12 }}><Price p={p} big light />{gone || off > 0 ? <Txt color={c.ink}>{gone ? tr('خلصت', 'Sold out') : tr(`وفّري ${off}%`, `Save ${off}%`)}</Txt> : null}</View>
          </View>
        </View>
      </Press>
      <View style={{ position: 'absolute', top: 14, end: 14 }}><LikeButton id={p.id} size={46} /></View>
    </View>
  );
}

export function ProductCard({ p, width, tall }: { p: Product; width: number; tall?: boolean }) {
  const off = saving(p);
  const gone = !inStock(p);
  const height = Math.round(width * (tall ? 1.5 : 1.34));
  return (
    <View style={{ width }}>
      <Press accessibilityRole="link" accessibilityLabel={`${p.name}${SEP}${money(p.price)}${gone ? SEP + tr('خلصت', 'Sold out') : ''}`} onPress={(e) => openProduct(p.id, e.currentTarget)} style={{ gap: 8 }}>
        <View {...RISE} style={{ borderRadius: 4, overflow: 'hidden', width, height, backgroundColor: c.line }}>
          <Photo path={p.images[0]} small={width < 200} style={{ width, height, opacity: gone ? 0.5 : 1 }} recyclingKey={p.id} />
          {gone || off > 0 ? (
            <View style={{ position: 'absolute', bottom: 10, start: 10, backgroundColor: gone ? c.muted : c.velvet, borderRadius: 3, paddingHorizontal: 9, paddingVertical: 2 }}>
              <Txt v="small" color="#FFF" style={{ fontFamily: font.body, fontSize: 12 }}>{gone ? tr('خلصت', 'Sold out') : tr(`وفّري ${off}%`, `Save ${off}%`)}</Txt>
            </View>
          ) : null}
        </View>
        <View style={{ paddingHorizontal: 2 }}><Txt numberOfLines={1}>{p.name}</Txt><Price p={p} /></View>
      </Press>
      <View style={{ position: 'absolute', top: 10, end: 10 }}><LikeButton id={p.id} /></View>
    </View>
  );
}
