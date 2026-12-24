import { useMemo, useState } from 'react';
import { Pressable, Share, View, useWindowDimensions } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeIn, interpolate, interpolateColor, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronRight, Share2, ShoppingBag, Sparkles, X, ZoomIn } from '@remai/core/src/icons';
import { Bar, Button, Failed, IconButton, Loading, Photo, Pop, Press, Stepper, Txt, c, font, money, notify, tick, type Product } from '@remai/core';
import { flyToBag } from '../../components/fly';
import { LikeButton, Price, ProductCard, inStock, saving } from '../../components/product-card';
import { useCardWidth } from '../../components/product-grid';
import { useBag, useBagCount } from '../../lib/bag';
import { useCatalog, useCategories, useProduct, useProducts, useSettings } from '../../lib/data';
import { Lens } from '../../components/lens';
import { useTakeLook } from '../../components/look-sheet';
import { Backdrop, Piece, PosterTitle } from '../../components/stage';
import { SWATCH, WORLD, completeLook, cutOf, mySize, photosOf, useSizes, worldOf } from '../../lib/world';

export default function ProductScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useProduct(id);
  if (q.data) return <Details key={q.data.id} p={q.data} />;
  return <View style={{ flex: 1 }}><Bar back title="" />{q.isError ? <Failed error={q.error} retry={() => q.refetch()} /> : <Loading />}</View>;
}

function Round({ children }: { children: React.ReactNode }) {
  return <View style={{ borderRadius: 22, backgroundColor: '#FFF' }}>{children}</View>;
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
  const [usual] = useState(() => mySize(p, useSizes.getState().mine)), keep = useSizes((s) => s.keep);
  const [size, setSize] = useState(sizes.length === 1 ? sizes[0] : usual);
  const [qty, setQty] = useState(1);
  const [at, setAt] = useState(0);
  const [asked, setAsked] = useState(false); // tapped add before choosing
  const pick = variants.find((v) => v.color === color && v.size === size);
  const has = (cl: string, sz: string) => variants.some((v) => v.stock > 0 && (!cl || v.color === cl) && (!sz || v.size === sz));
  const sold = !inStock(p);
  const others = useProducts({ category: p.category_id }).data?.pages[0]?.filter((x) => x.id !== p.id).slice(0, 6) ?? [];
  const cw = useCardWidth();
  const H = Math.round(w * 1.36);
  // The piece on its own first, then its photos.
  const cut = cutOf(p), shots = cut ? [cut, ...photosOf(p)] : photosOf(p);
  const isCut = !!cut && at === 0;
  const base = worldOf(p), world = (color && WORLD[color]) || base;
  const [lens, setLens] = useState(false);
  const catalog = useCatalog().data, shelves = useCategories().data;
  const extras = useMemo(() => (catalog && shelves ? completeLook(p, catalog, shelves, 3) : []), [p, catalog, shelves]);

  const y = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => { y.value = e.contentOffset.y; });
  // Choosing a colour repaints the backdrop.
  const [paint, setPaint] = useState({ from: base.bg, to: base.bg });
  const mix = useSharedValue(1);
  const wall = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(mix.value, [0, 1], [paint.from, paint.to]) }));
  const chooseColor = (x: string) => {
    tick(); setColor(x); setQty(1); if (size && !has(x, size)) setSize('');
    const to = (WORLD[x] ?? base).bg; if (to !== paint.to) { setPaint({ from: paint.to, to }); mix.value = 0; mix.value = withTiming(1, { duration: 420 }); }
  };
  const poster = useAnimatedStyle(() => ({ transform: [{ translateY: interpolate(y.value, [0, H], [0, H * 0.62], 'clamp') }], opacity: interpolate(y.value, [0, H * 0.6], [1, 0], 'clamp') }));
  // The photo lags behind the page as it scrolls away, and stretches when pulled down.
  const photo = useAnimatedStyle(() => ({ transform: [{ translateY: interpolate(y.value, [-200, 0, H], [-100, 0, H * 0.36], 'clamp') }, { scale: interpolate(y.value, [-200, 0], [1.3, 1], 'clamp') }] }));

  // Once the photo has gone, a black bar carries the name behind the round buttons.
  const bar = useAnimatedStyle(() => ({ opacity: interpolate(y.value, [H - 130, H - 60], [0, 1], 'clamp') }));

  const addToBag = () => {
    if ((colors.length && !color) || (sizes.length && !size)) { setAsked(true); return notify(colors.length && !color ? 'اختاري اللون الأول.' : 'اختاري المقاس الأول.', true); }
    if (!pick || pick.stock < 1) return notify('الاختيار ده خلص. جرّبي مقاس أو لون تاني.', true);
    add({ variantId: pick.id, productId: p.id, qty: Math.min(qty, pick.stock) }, pick.stock);
    flyToBag([p], [color, size].filter(Boolean).join('، '));
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.paper }}>
      <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16} contentContainerStyle={{ paddingBottom: 28 }}>
        <Animated.View style={[{ height: H, overflow: 'hidden' }, wall]}>
          {isCut ? (
            <>
              <Backdrop world={world} size={H * 1.7} top={H * 0.5} />
              <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: top + 58, left: 0, right: 0 }, poster]}><PosterTitle text={p.name} world={world} width={w} max={H * 0.36} /></Animated.View>
            </>
          ) : null}
          <Animated.View style={[{ width: w, height: H }, photo]}>
            <Animated.View key={at} entering={FadeIn.duration(320)} style={{ flex: 1 }}>
              {isCut ? <Photo path={cut} contentFit="contain" contentPosition="bottom" priority="high" accessibilityLabel={p.name} style={{ position: 'absolute', left: 0, right: 0, bottom: 26, height: H * 0.72, backgroundColor: 'transparent' }} />
                : <Photo path={shots[at]} style={{ width: w, height: H }} accessibilityLabel={`${p.name}، صورة ${at + 1}`} />}
              {lens ? isCut ? <View style={{ position: 'absolute', left: 0, bottom: 26, width: w, height: H * 0.72 }}><Lens path={cut} w={w} h={H * 0.72} fit="contain" bg={world.glow} start={0.3} /></View> : <Lens path={shots[at]} w={w} h={H} fit="cover" bg={c.line} start={0.38} /> : null}
            </Animated.View>
          </Animated.View>
          {isCut ? null : <LinearGradient pointerEvents="none" colors={['rgba(43,7,24,0.3)', 'rgba(43,7,24,0)']} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 120 }} />}
          {shots.length ? (
            <Press accessibilityRole="button" accessibilityLabel={lens ? 'شيلي العدسة' : 'قرّبي على القماش'} onPress={() => { tick(); setLens(!lens); }} style={{ position: 'absolute', left: 16, bottom: 52, minHeight: 46, borderRadius: 23, backgroundColor: '#FFF', flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16 }}>
              {lens ? <X size={19} color={c.ink} /> : <ZoomIn size={19} color={c.ink} />}<Txt style={{ fontFamily: font.medium }}>{lens ? 'تمام' : 'قرّبي'}</Txt>
            </Press>
          ) : null}
        </Animated.View>
        <View style={{ marginTop: -34, backgroundColor: c.paper, borderTopLeftRadius: 38, borderTopRightRadius: 38, padding: 22, gap: 22 }}>
          {shots.length > 1 ? (
            <View style={{ position: 'absolute', top: -84, right: 20, flexDirection: 'row', gap: 8 }}>
              {shots.map((im, i) => (
                <Press key={im} accessibilityRole="button" accessibilityLabel={`صورة ${i + 1}`} accessibilityState={{ selected: i === at }} onPress={() => { setLens(false); setAt(i); }} style={{ borderRadius: 18, borderWidth: 3, borderColor: i === at ? c.velvet : '#FFF', overflow: 'hidden', backgroundColor: world.glow }}>
                  <Photo path={im} small contentFit={im === cut ? 'contain' : 'cover'} style={{ width: 48, height: 62, ...(im === cut ? { backgroundColor: 'transparent' } : null) }} />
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
                  <Press key={x} accessibilityRole="button" accessibilityLabel={x} accessibilityState={{ selected: on, disabled: off }} disabled={off} onPress={() => chooseColor(x)}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 46, paddingHorizontal: SWATCH[x] ? 8 : 16, paddingLeft: 16, borderRadius: 23, borderWidth: on ? 2 : 1, borderColor: on ? c.ink : c.line, opacity: off ? 0.35 : 1 }}>
                    {SWATCH[x] ? <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: SWATCH[x], borderWidth: 1, borderColor: 'rgba(0,0,0,0.12)' }} /> : null}
                    <Txt style={{ fontFamily: on ? font.bold : font.body }}>{x}</Txt>
                  </Press>
                );
              })}
            </Choice>
          ) : null}
          {sizes.length ? (
            <Choice label="المقاس" value={size && sizes.length > 1 && size === usual ? `${size}، مقاسك المعتاد` : size} missing={asked && !size}>
              {sizes.map((x) => {
                const on = x === size; const off = !has(color, x);
                return (
                  <Press key={x} depth={0.88} accessibilityRole="button" accessibilityLabel={x} accessibilityState={{ selected: on, disabled: off }} disabled={off} onPress={() => { tick(); setSize(x); setQty(1); keep(p, x); }}
                    style={{ minWidth: 56, height: 52, paddingHorizontal: 14, borderRadius: 26, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.ink : off ? c.tissue : c.paper, borderWidth: 1, borderColor: on ? c.ink : c.line }}>
                    <Txt color={on ? '#FFF' : off ? '#B9A7AA' : c.ink} style={{ fontFamily: font.bold, textDecorationLine: off ? 'line-through' : 'none' }}>{x}</Txt>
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
          {extras.length && !sold ? <CompleteLook p={p} extras={extras} color={color} /> : null}
          <View style={{ backgroundColor: c.goldTint, borderRadius: 24, padding: 16, gap: 2 }}>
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

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, backgroundColor: c.paper, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 12 + bottom, boxShadow: '0 -10px 30px rgba(92,10,42,0.12)' }}>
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

/** What goes with this piece, chosen by colour and price from the other departments. */
function CompleteLook({ p, extras, color }: { p: Product; extras: Product[]; color: string }) {
  const world = worldOf(p);
  const look = useTakeLook([p, ...extras], color);
  return (
    <View style={{ marginHorizontal: -22, backgroundColor: world.bg, paddingTop: 24, paddingBottom: 22, gap: 16, overflow: 'hidden' }}>
      <Backdrop world={world} size={760} top={190} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 22 }}><Sparkles size={22} color={world.deep} /><Txt v="title" color={world.deep}>كمّلي الطلّة</Txt></View>
      <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 14 }}>
        {extras.map((x) => (
          <Press key={x.id} accessibilityRole="link" accessibilityLabel={`${x.name}، ${money(x.price)}`} onPress={() => router.push(`/product/${x.id}`)} style={{ flex: 1, alignItems: 'center', gap: 4 }}>
            <Piece p={x} w={104} h={112} />
            <Txt v="small" color={world.deep} numberOfLines={1} style={{ fontFamily: font.medium }}>{x.name}</Txt><Txt v="small" color={world.deep} style={{ fontFamily: font.bold }}>{money(x.price)}</Txt>
          </Press>
        ))}
      </View>
      <Press accessibilityRole="button" onPress={look.choose} style={{ marginHorizontal: 22, minHeight: 56, borderRadius: 28, backgroundColor: world.deep, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 22 }}>
        <Txt color="#FFF" style={{ fontFamily: font.bold, fontSize: 16 }}>خدي الطلّة كاملة</Txt><Txt color={world.pop} style={{ fontFamily: font.bold, fontSize: 16 }}>{money([p, ...extras].reduce((n, x) => n + x.price, 0))}</Txt>
      </Press>
      {look.sheet}
    </View>
  );
}
