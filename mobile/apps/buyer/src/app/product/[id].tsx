import { useMemo, useEffect, useState } from 'react';
import { Platform, Pressable, Share, View, useWindowDimensions } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeIn, interpolate, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue } from '@remai/core/src/anim';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Share2, ShoppingBag, X, ZoomIn } from '@remai/core/src/icons';
import { Back, Bar, Button, Failed, IconButton, Loading, Photo, Pop, Press, Stepper, Txt, c, font, money, notify, photo as photoUrl, tick, type Product, tr, SEP, say, arabicText } from '@remai/core';
import { flyToBag } from '../../components/fly';
import { LikeButton, Price, ProductCard, inStock, saving } from '../../components/product-card';
import { useCardWidth } from '../../components/product-grid';
import { useBag, useBagCount } from '../../lib/bag';
import { useCatalog, useCategories, useProduct, useProducts } from '../../lib/data';
import { Backdrop } from '../../components/backdrop';
import { useWide } from '../../lib/wide';
import { ambient } from '../../lib/ambient';
import { useTone } from '../../lib/tone';
import { goBack, openProduct } from '../../lib/morph';
import { Lens } from '../../components/lens';
import { useTakeLook } from '../../components/look-sheet';
import { SWATCH, completeLook, mySize, useSizes } from '../../lib/world';

const web = Platform.OS === 'web';

export default function ProductScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useProduct(id);
  if (q.data) return <Details key={q.data.id} p={q.data} />;
  return <View style={{ flex: 1 }}><Bar back title="" />{q.isError ? <Failed error={q.error} retry={() => q.refetch()} /> : <Loading />}</View>;
}

function Details({ p }: { p: Product }) {
  const win = useWindowDimensions(), desk = useWide(), { wide } = desk, w = wide ? desk.w : Math.min(win.width, 560);
  const { top, bottom } = useSafeAreaInsets();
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
  const H = wide ? win.height : Math.round(Math.min(w * 1.5, Math.max(win.height - 262, w))); // the name and price stay in sight on a short phone
  const shots = p.images;
  useEffect(() => { if (shots[0]) ambient(photoUrl(shots[0], true)); }, [shots]);
  const [lens, setLens] = useState(false);
  const tone = useTone(shots[0] ? photoUrl(shots[0], true) : undefined); // the page is the colour of the room in the photograph
  const melt = web ? ({ transitionProperty: 'background-color', transitionDuration: '700ms' } as object) : null;
  const catalog = useCatalog().data, shelves = useCategories().data;
  const extras = useMemo(() => (catalog && shelves ? completeLook(p, catalog, shelves, 2) : []), [p, catalog, shelves]);

  const y = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => { y.value = e.contentOffset.y; });
  const chooseColor = (x: string) => { tick(); setColor(x); setQty(1); if (size && !has(x, size)) setSize(''); };
  // In the installed app the photo lags behind the page as it scrolls away, and stretches when pulled down. On the web it
  // stays and the page slides over it, which the browser does by itself without a frame lost.
  const photo = useAnimatedStyle(() => (web ? {} : { transform: [{ translateY: interpolate(y.value, [-200, 0, H], [-100, 0, H * 0.36], 'clamp') }, { scale: interpolate(y.value, [-200, 0], [1.3, 1], 'clamp') }] }));

  // Once the photo has gone, a deep bar carries the name behind the round buttons.
  const bar = useAnimatedStyle(() => ({ opacity: interpolate(y.value, [H - 130, H - 60], [0, 1], 'clamp') }));

  const addToBag = () => {
    if ((colors.length && !color) || (sizes.length && !size)) { setAsked(true); return notify(colors.length && !color ? tr('اختاري اللون الأول.', 'Choose a colour first.') : tr('اختاري المقاس الأول.', 'Choose a size first.'), true); }
    if (!pick || pick.stock < 1) return notify(tr('الاختيار ده خلص. جرّبي مقاس أو لون تاني.', 'This one is sold out. Try another size or colour.'), true);
    add({ variantId: pick.id, productId: p.id, qty: Math.min(qty, pick.stock) }, pick.stock);
    flyToBag([p], [color, size].filter(Boolean).map(say).join(SEP));
  };

  const share = () => Share.share({ message: tr(`${p.name} من ريماي بـ ${money(p.price)}`, `${p.name} from Remai, ${money(p.price)}`) }).catch(() => {});
  const picture = (
        <View {...({ dataSet: { piece: p.id } } as object)} style={[{ width: w, height: H, overflow: 'hidden', backgroundColor: c.line }, web && shots[0] ? ({ ...(wide ? null : { position: 'sticky', top: 0 }), backgroundImage: `url("${photoUrl(shots[0], true)}")`, backgroundSize: 'cover', backgroundPosition: 'top' } as object) : null]}>
          <Animated.View style={[{ width: w, height: H }, photo]}>
            <Animated.View key={at} entering={FadeIn.duration(320)} style={{ flex: 1 }}>
              <Photo path={shots[at]} contentPosition="top" priority="high" style={{ width: w, height: H, backgroundColor: 'transparent' }} accessibilityLabel={tr(`${p.name}، صورة ${at + 1}`, `${p.name}, photo ${at + 1}`)} />
              {lens ? <Lens path={shots[at]} w={w} h={H} start={0.38} /> : null}
            </Animated.View>
          </Animated.View>
          <LinearGradient pointerEvents="none" colors={['rgba(252,244,242,0.6)', 'rgba(252,244,242,0)']} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 120 }} />
          {wide ? null : <LinearGradient pointerEvents="none" colors={[tone.clear, tone.deep] as [string, string]} style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 150 }} />}
          {shots.length ? (
            <Press accessibilityRole="button" accessibilityLabel={lens ? tr('شيلي العدسة', 'Remove the magnifier') : tr('قرّبي على القماش', 'Look closer at the fabric')} onPress={() => { tick(); setLens(!lens); }} style={{ position: 'absolute', end: 22, bottom: 22, minHeight: 44, borderRadius: 22, backgroundColor: 'rgba(255,250,248,0.94)', flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16 }}>
              {lens ? <X size={19} color={c.ink} /> : <ZoomIn size={19} color={c.ink} />}<Txt color={c.ink} style={{ fontFamily: font.medium }}>{lens ? tr('تمام', 'Done') : tr('قرّبي', 'Zoom in')}</Txt>
            </Press>
          ) : null}
        </View>
  );
  const thumbs = (
    <>
          {shots.length > 1 ? (
            <View style={wide ? { flexDirection: 'row', gap: 12 } : { position: 'absolute', top: -76, start: 22, flexDirection: 'row', gap: 8 }}>
              {shots.map((im, i) => (
                <Press key={im} accessibilityRole="button" accessibilityLabel={tr(`صورة ${i + 1}`, `Photo ${i + 1}`)} accessibilityState={{ selected: i === at }} onPress={() => { setLens(false); setAt(i); }} style={{ borderRadius: 4, borderWidth: 1.5, borderColor: '#FFF', overflow: 'hidden', opacity: i === at ? 1 : 0.72 }}>
                  <Photo path={im} small style={{ width: wide ? 72 : 45, height: wide ? 96 : 60 }} />
                </Press>
              ))}
            </View>
          ) : null}
    </>
  );
  const details = (
    <>
          <View style={{ gap: 2 }}>
            <Txt v="title" accessibilityRole="header" style={{ fontFamily: font.light, fontSize: wide ? 56 : 32, lineHeight: wide ? 80 : 50 }}>{p.name}</Txt>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Price p={p} big />
              {saving(p) > 0 ? <Txt color={c.accent}>{tr('وفّري', 'Save')} {money(p.compare_at_price! - p.price)}</Txt> : null}
            </View>
          </View>
          {colors.length ? (
            <Choice label={tr('اللون', 'Colour')} value={say(color)} missing={asked && !color}>
              {colors.map((x) => {
                const on = x === color; const off = !has(x, '');
                return (
                  <Press key={x} accessibilityRole="button" accessibilityLabel={say(x)} accessibilityState={{ selected: on, disabled: off }} disabled={off} onPress={() => chooseColor(x)}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 46, paddingHorizontal: SWATCH[x] ? 8 : 16, paddingEnd: 16, borderRadius: 23, borderWidth: 1, borderColor: on ? c.goldInk : 'rgba(42,11,23,0.18)', opacity: off ? 0.35 : 1 }}>
                    {SWATCH[x] ? <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: SWATCH[x], borderWidth: 1, borderColor: 'rgba(42,11,23,0.16)' }} /> : null}
                    <Txt style={{ fontFamily: on ? font.medium : font.body }}>{say(x)}</Txt>
                  </Press>
                );
              })}
            </Choice>
          ) : null}
          {sizes.length ? (
            <Choice label={tr('المقاس', 'Size')} value={size && sizes.length > 1 && size === usual ? `${say(size)}${SEP}${tr('مقاسك المعتاد', 'your usual size')}` : say(size)} missing={asked && !size}>
              {sizes.map((x) => {
                const on = x === size; const off = !has(color, x);
                return (
                  <Press key={x} depth={0.88} accessibilityRole="button" accessibilityLabel={say(x)} accessibilityState={{ selected: on, disabled: off }} disabled={off} onPress={() => { tick(); setSize(x); setQty(1); keep(p, x); }}
                    style={{ minWidth: 56, height: 52, paddingHorizontal: 14, borderRadius: 26, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.ink : 'transparent', borderWidth: 1, borderColor: on ? c.ink : 'rgba(42,11,23,0.18)' }}>
                    <Txt color={on ? c.tissue : off ? c.muted : c.ink} style={{ fontFamily: on ? font.medium : font.body, textDecorationLine: off ? 'line-through' : 'none' }}>{say(x)}</Txt>
                  </Press>
                );
              })}
            </Choice>
          ) : null}
          {!sold ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
              <Stepper value={qty} max={Math.min(pick?.stock ?? 20, 20)} onChange={setQty} />
              {pick && pick.stock > 0 && pick.stock <= 3 ? <Txt color={c.rose} style={{ fontFamily: font.medium }}>{tr(`فاضل ${pick.stock} بس بالاختيار ده`, `Only ${pick.stock} left in this choice`)}</Txt> : null}
            </View>
          ) : null}
          {p.description ? <Txt style={{ fontSize: 16, lineHeight: 30, ...(arabicText(p.description) ? { writingDirection: 'rtl', textAlign: 'right' } : null) }}>{p.description}</Txt> : null}
          {extras.length && !sold ? <CompleteLook p={p} extras={extras} color={color} /> : null}
          {others.length ? (
            <View style={{ gap: 12 }}>
              <Txt v="title">{tr('من نفس القسم', 'More like this')}</Txt>
              <Animated.ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -22 }} contentContainerStyle={{ gap: 12, paddingHorizontal: 22 }}>
                {others.map((x) => <ProductCard key={x.id} p={x} width={Math.round(cw * 0.86)} />)}
              </Animated.ScrollView>
            </View>
          ) : null}
    </>
  );
  const buy = (
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, backgroundColor: wide ? 'transparent' : tone.deep, paddingHorizontal: wide ? 0 : 20, paddingTop: 12, paddingBottom: 12 + bottom, borderTopWidth: 1, borderColor: 'rgba(42,11,23,0.08)', ...melt }}>
        <View><Txt v="small">{tr('الإجمالي', 'Total')}</Txt><Txt v="strong" style={{ fontSize: 18 }}>{money(p.price * qty)}</Txt></View>
        <Button title={sold ? tr('خلصت', 'Sold out') : tr('ضيفيها للسلة', 'Add to bag')} icon={sold ? undefined : ShoppingBag} disabled={sold} onPress={addToBag} style={{ flex: 1, borderRadius: 28 }} />
      </View>
  );

  // On a computer the photograph stays, hung where the home page had it, and only the words beside it move.
  if (wide) return (
    <View style={{ flex: 1, backgroundColor: c.tissue }}>
      <Backdrop uri={shots[0] ? photoUrl(shots[0], true) : undefined} frame={desk} />
      <View style={{ position: 'absolute', top: 0, left: desk.left }}>{picture}</View>
      <View style={{ position: 'absolute', top, bottom: 0, left: desk.left + w + Math.round(win.width * 0.045), right: Math.round(win.width * 0.045) }}>
        <Animated.ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 28, paddingTop: 34, paddingBottom: 40 }}>
          <Pressable accessibilityRole="button" onPress={goBack} style={{ flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 6, minHeight: 40, marginBottom: -14 }}><Back size={20} color={c.accent} /><Txt color={c.accent}>{tr('رجوع', 'Back')}</Txt></Pressable>
          {thumbs}
          {details}
        </Animated.ScrollView>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={{ flex: 1 }}>{buy}</View>
          <LikeButton id={p.id} size={52} />
          <IconButton icon={Share2} label={tr('شاركي القطعة', 'Share this piece')} size={21} color={c.ink} onPress={share} />
        </View>
      </View>
    </View>
  );
  return (
    <View style={{ flex: 1, backgroundColor: tone.deep, ...melt }}>
      <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16} contentContainerStyle={{ paddingBottom: 28 }}>
        {picture}
        <View style={{ backgroundColor: tone.deep, padding: 22, paddingTop: 6, gap: 26, zIndex: 1, ...melt }}>
          {thumbs}
          {details}
        </View>
      </Animated.ScrollView>

      <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, left: 0, right: 0, height: top + 60, backgroundColor: tone.deep, paddingTop: top + 10, paddingStart: 62, paddingEnd: 160 }, bar]}>
        <Txt v="heading" color={c.ink} numberOfLines={1} style={{ lineHeight: 40 }}>{p.name}</Txt>
      </Animated.View>
      <View pointerEvents="box-none" style={{ position: 'absolute', top: top + 8, left: 12, right: 12, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <IconButton icon={Back} label={tr('رجوع', 'Back')} size={26} color={c.ink} onPress={goBack} />
        <View style={{ flex: 1 }} pointerEvents="none" />
        <IconButton icon={Share2} label={tr('شاركي القطعة', 'Share this piece')} size={20} color={c.ink} onPress={share} />
        <LikeButton id={p.id} size={44} />
        <Pressable accessibilityRole="button" accessibilityLabel={tr(`السلة، فيها ${n}`, `Bag, ${n} inside`)} onPress={() => router.navigate('/bag')}>
          <Pop beat={n}>
            <View style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><ShoppingBag size={21} color={c.ink} strokeWidth={1.6} /></View>
            {n ? <View style={{ position: 'absolute', top: 0, right: -2, minWidth: 20, height: 20, borderRadius: 10, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 }}><Txt style={{ fontFamily: font.bold, fontSize: 12, lineHeight: 18 }} color={c.onButton}>{n}</Txt></View> : null}
          </Pop>
        </Pressable>
      </View>

      {buy}
    </View>
  );
}

function Choice({ label, value, missing, children }: { label: string; value: string; missing: boolean; children: React.ReactNode }) {
  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', gap: 8 }}><Txt v="strong" color={missing ? c.rose : c.ink}>{label}</Txt><Txt color={missing ? c.rose : c.muted}>{value || (missing ? tr('لسه ما اخترتيش', 'Not chosen yet') : '')}</Txt></View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{children}</View>
    </View>
  );
}

/** What goes with this piece, chosen by colour and price from the other departments. */
function CompleteLook({ p, extras, color }: { p: Product; extras: Product[]; color: string }) {
  const look = useTakeLook([p, ...extras], color);
  return (
    <View style={{ gap: 14 }}>
      <Txt v="title">{tr('كمّلي الطلّة', 'Complete the look')}</Txt>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {extras.map((x) => (
          <Press key={x.id} accessibilityRole="link" accessibilityLabel={`${x.name}${SEP}${money(x.price)}`} onPress={(e) => openProduct(x.id, e.currentTarget)} style={{ flex: 1, maxWidth: 230, gap: 6 }}>
            <View {...({ dataSet: { photo: '' } } as object)}><Photo path={x.images[0]} small style={{ width: '100%', aspectRatio: 0.75, borderRadius: 4 }} /></View>
            <View><Txt numberOfLines={1}>{x.name}</Txt><Txt color={c.muted}>{money(x.price)}</Txt></View>
          </Press>
        ))}
      </View>
      <Press accessibilityRole="button" onPress={look.choose} style={{ width: '100%', maxWidth: 520, minHeight: 56, borderRadius: 28, borderWidth: 1, borderColor: c.ink, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 22 }}>
        <Txt style={{ fontFamily: font.medium, fontSize: 15 }}>{tr('خدي الطلّة كاملة', 'Get the look')}</Txt><Txt style={{ fontFamily: font.title, fontSize: 15 }}>{money([p, ...extras].reduce((n, x) => n + x.price, 0))}</Txt>
      </Press>
      {look.sheet}
    </View>
  );
}
