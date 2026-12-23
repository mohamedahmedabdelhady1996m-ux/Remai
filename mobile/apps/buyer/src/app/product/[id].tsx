import { useState } from 'react';
import { Pressable, Share, View, useWindowDimensions } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeIn, interpolate, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronRight, Share2, ShoppingBag } from '@remai/core/src/icons';
import { Bar, Button, Drift, Failed, IconButton, Loading, Photo, Pop, Press, Stepper, Txt, c, font, money, notify, tick, type Product } from '@remai/core';
import { flyToBag } from '../../components/fly';
import { LikeButton, Price, ProductCard, inStock, saving } from '../../components/product-card';
import { useCardWidth } from '../../components/product-grid';
import { useBag, useBagCount } from '../../lib/bag';
import { useProduct, useProducts, useSettings } from '../../lib/data';

export default function ProductScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useProduct(id);
  if (q.data) return <Details key={q.data.id} p={q.data} />;
  return <View style={{ flex: 1 }}><Bar back title="" />{q.isError ? <Failed error={q.error} retry={() => q.refetch()} /> : <Loading />}</View>;
}

const SWATCH: Record<string, string> = {
  'أسود': '#17110F', 'أبيض': '#FFFFFF', 'أوف وايت': '#F4EDE0', 'بيج': '#D9C3A0', 'كحلي': '#1F2A4A', 'أزرق': '#2F5FA8', 'لبني': '#A9CDE8', 'أحمر': '#B3202A', 'نبيتي': '#6B1730',
  'بمبي': '#EDB1BC', 'وردي': '#EDB1BC', 'روز': '#D98C96', 'أخضر': '#2F6B4A', 'زيتي': '#5F6334', 'تركواز': '#2B7F80', 'بني': '#6B432A', 'جملي': '#B98149', 'رمادي': '#8C8A8C', 'موف': '#8D6AA6', 'أصفر': '#E3B93C', 'برتقالي': '#DD7A35', 'دهبي': '#D3A24C', 'فضي': '#C3C6CB',
};

function Round({ children }: { children: React.ReactNode }) {
  return <View style={{ borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.92)' }}>{children}</View>;
}

function Details({ p }: { p: Product }) {
  const w = Math.min(useWindowDimensions().width, 560);
  const { top, bottom } = useSafeAreaInsets();
  const settings = useSettings().data;
  const add = useBag((s) => s.add);
  const n = useBagCount();
  const variants = p.product_variants.filter((v) => v.active).sort((a, b) => a.sort - b.sort);
  const colors = [...new Set(variants.map((v) => v.color).filter(Boolean))];
  const sizes = [...new Set(variants.map((v) => v.size).filter(Boolean))];
  const [color, setColor] = useState(colors.length === 1 ? colors[0] : '');
  const [size, setSize] = useState(sizes.length === 1 ? sizes[0] : '');
  const [qty, setQty] = useState(1);
  const [at, setAt] = useState(0);
  const [asked, setAsked] = useState(false); // tapped add before choosing
  const pick = variants.find((v) => v.color === color && v.size === size);
  const has = (cl: string, sz: string) => variants.some((v) => v.stock > 0 && (!cl || v.color === cl) && (!sz || v.size === sz));
  const sold = !inStock(p);
  const others = useProducts({ category: p.category_id }).data?.pages[0]?.filter((x) => x.id !== p.id).slice(0, 6) ?? [];
  const cw = useCardWidth();
  const H = Math.round(w * 1.3);

  const y = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => { y.value = e.contentOffset.y; });
  // The photo lags behind the page as it scrolls away, and stretches when pulled down.
  const photo = useAnimatedStyle(() => ({ transform: [{ translateY: interpolate(y.value, [-200, 0, H], [-100, 0, H * 0.45], 'clamp') }, { scale: interpolate(y.value, [-200, 0], [1.3, 1], 'clamp') }] }));

  // Once the photo has gone, a black bar carries the name behind the round buttons.
  const bar = useAnimatedStyle(() => ({ opacity: interpolate(y.value, [H - 130, H - 60], [0, 1], 'clamp') }));

  const addToBag = () => {
    if ((colors.length && !color) || (sizes.length && !size)) { setAsked(true); return notify(colors.length && !color ? 'اختاري اللون الأول.' : 'اختاري المقاس الأول.', true); }
    if (!pick || pick.stock < 1) return notify('الاختيار ده خلص. جرّبي مقاس أو لون تاني.', true);
    add({ variantId: pick.id, productId: p.id, qty: Math.min(qty, pick.stock) }, pick.stock);
    flyToBag(p, [color, size].filter(Boolean).join('، '));
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.paper }}>
      <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16} contentContainerStyle={{ paddingBottom: 28 }}>
        <View style={{ height: H, overflow: 'hidden', backgroundColor: c.line }}>
          <Animated.View style={[{ width: w, height: H }, photo]}>
            <Animated.View key={at} entering={FadeIn.duration(380)} style={{ flex: 1 }}>
              <Drift on ms={9000}><Photo path={p.images[at]} style={{ width: w, height: H }} accessibilityLabel={`${p.name}، صورة ${at + 1}`} /></Drift>
            </Animated.View>
          </Animated.View>
          <LinearGradient pointerEvents="none" colors={['rgba(0,0,0,0.28)', 'rgba(0,0,0,0)']} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 120 }} />
        </View>
        <View style={{ marginTop: -34, backgroundColor: c.paper, borderTopLeftRadius: 32, borderTopRightRadius: 32, padding: 22, gap: 22 }}>
          {p.images.length > 1 ? (
            <View style={{ position: 'absolute', top: -84, right: 20, flexDirection: 'row', gap: 8 }}>
              {p.images.map((im, i) => (
                <Press key={im} accessibilityRole="button" accessibilityLabel={`صورة ${i + 1}`} accessibilityState={{ selected: i === at }} onPress={() => setAt(i)} style={{ borderRadius: 13, borderWidth: 2, borderColor: i === at ? c.goldLight : 'rgba(255,255,255,0.7)', overflow: 'hidden' }}>
                  <Photo path={im} small style={{ width: 50, height: 64 }} />
                </Press>
              ))}
            </View>
          ) : null}
          <View style={{ gap: 2 }}>
            <Txt v="title" accessibilityRole="header" style={{ fontSize: 33, lineHeight: 50 }}>{p.name}</Txt>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Price p={p} big />
              {saving(p) > 0 ? <View style={{ backgroundColor: c.roseTint, borderRadius: 14, paddingHorizontal: 10, paddingVertical: 2 }}><Txt v="small" color={c.rose} style={{ fontFamily: font.bold }}>وفّري {money(p.compare_at_price! - p.price)}</Txt></View> : null}
            </View>
          </View>
          {colors.length ? (
            <Choice label="اللون" value={color} missing={asked && !color}>
              {colors.map((x) => {
                const on = x === color; const off = !has(x, '');
                return (
                  <Press key={x} accessibilityRole="button" accessibilityLabel={x} accessibilityState={{ selected: on, disabled: off }} disabled={off} onPress={() => { tick(); setColor(x); setQty(1); if (size && !has(x, size)) setSize(''); }}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 46, paddingHorizontal: SWATCH[x] ? 8 : 16, paddingLeft: 16, borderRadius: 23, borderWidth: on ? 2 : 1, borderColor: on ? c.ink : c.line, opacity: off ? 0.35 : 1 }}>
                    {SWATCH[x] ? <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: SWATCH[x], borderWidth: 1, borderColor: 'rgba(0,0,0,0.12)' }} /> : null}
                    <Txt style={{ fontFamily: on ? font.bold : font.body }}>{x}</Txt>
                  </Press>
                );
              })}
            </Choice>
          ) : null}
          {sizes.length ? (
            <Choice label="المقاس" value={size} missing={asked && !size}>
              {sizes.map((x) => {
                const on = x === size; const off = !has(color, x);
                return (
                  <Press key={x} depth={0.88} accessibilityRole="button" accessibilityLabel={x} accessibilityState={{ selected: on, disabled: off }} disabled={off} onPress={() => { tick(); setSize(x); setQty(1); }}
                    style={{ minWidth: 56, height: 52, paddingHorizontal: 14, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.box : off ? c.tissue : c.paper, borderWidth: 1, borderColor: on ? c.box : c.line }}>
                    <Txt color={on ? c.goldLight : off ? '#B9A7AA' : c.ink} style={{ fontFamily: font.bold, textDecorationLine: off ? 'line-through' : 'none' }}>{x}</Txt>
                  </Press>
                );
              })}
            </Choice>
          ) : null}
          {!sold ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
              <Stepper value={qty} max={Math.min(pick?.stock ?? 20, 20)} onChange={setQty} />
              {pick && pick.stock > 0 && pick.stock <= 3 ? <Txt color={c.rose} style={{ fontFamily: font.medium }}>فاضل {pick.stock} بس بالاختيار ده</Txt> : null}
            </View>
          ) : null}
          {p.description ? <Txt style={{ fontSize: 16, lineHeight: 30 }}>{p.description}</Txt> : null}
          <View style={{ backgroundColor: c.goldTint, borderRadius: 18, padding: 16, gap: 2 }}>
            <Txt v="strong">ادفعي لما تستلمي</Txt>
            <Txt color={c.goldInk}>بنكلمك نأكّد قبل الشحن، ومعاكي {settings?.return_days ?? 14} يوم للاسترجاع.</Txt>
          </View>
          {others.length ? (
            <View style={{ gap: 12 }}>
              <Txt v="title">من نفس القسم</Txt>
              <Animated.ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -22 }} contentContainerStyle={{ gap: 12, paddingHorizontal: 22 }}>
                {others.map((x) => <ProductCard key={x.id} p={x} width={Math.round(cw * 0.86)} />)}
              </Animated.ScrollView>
            </View>
          ) : null}
        </View>
      </Animated.ScrollView>

      <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, left: 0, right: 0, height: top + 60, backgroundColor: c.box, paddingTop: top + 10, paddingRight: 66, paddingLeft: 170 }, bar]}>
        <Txt v="heading" color="#FFF" numberOfLines={1} style={{ lineHeight: 40 }}>{p.name}</Txt>
      </Animated.View>
      <View pointerEvents="box-none" style={{ position: 'absolute', top: top + 8, left: 12, right: 12, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Round><IconButton icon={ChevronRight} label="رجوع" size={26} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} /></Round>
        <View style={{ flex: 1 }} pointerEvents="none" />
        <Round><IconButton icon={Share2} label="شاركي القطعة" size={20} onPress={() => Share.share({ message: `${p.name} من ريماي بـ ${money(p.price)}` }).catch(() => {})} /></Round>
        <LikeButton id={p.id} size={44} />
        <Pressable accessibilityRole="button" accessibilityLabel={`السلة، فيها ${n}`} onPress={() => router.navigate('/bag')}>
          <Pop beat={n}>
            <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c.box, alignItems: 'center', justifyContent: 'center' }}><ShoppingBag size={20} color={c.goldLight} /></View>
            {n ? <View style={{ position: 'absolute', top: -4, right: -4, minWidth: 20, height: 20, borderRadius: 10, backgroundColor: c.rose, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 }}><Txt style={{ fontFamily: font.bold, fontSize: 12, lineHeight: 18 }} color="#FFF">{n}</Txt></View> : null}
          </Pop>
        </Pressable>
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, backgroundColor: c.paper, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 12 + bottom, boxShadow: '0 -10px 30px rgba(110,50,50,0.10)' }}>
        <View><Txt v="small">الإجمالي</Txt><Txt v="strong" style={{ fontSize: 18 }}>{money(p.price * qty)}</Txt></View>
        <Button title={sold ? 'خلصت' : 'ضيفيها للسلة'} icon={sold ? undefined : ShoppingBag} disabled={sold} onPress={addToBag} style={{ flex: 1, borderRadius: 28 }} />
      </View>
    </View>
  );
}

function Choice({ label, value, missing, children }: { label: string; value: string; missing: boolean; children: React.ReactNode }) {
  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', gap: 8 }}><Txt v="strong" color={missing ? c.rose : c.ink}>{label}</Txt><Txt color={missing ? c.rose : c.muted}>{value || (missing ? 'لسه ما اخترتيش' : '')}</Txt></View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{children}</View>
    </View>
  );
}
