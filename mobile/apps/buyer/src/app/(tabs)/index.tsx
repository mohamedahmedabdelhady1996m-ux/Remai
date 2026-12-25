import { memo, startTransition, useEffect, useMemo, useRef, useState } from 'react';
import { Linking, Platform, Pressable, ScrollView, View, type GestureResponderEvent } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from '@remai/core/src/anim';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Search, ShoppingBag } from '@remai/core/src/icons';
import { Button, Empty, Failed, IconButton, InstallHint, Loading, Mark, Photo, Pop, Press, Txt, c, font, money, notifyError, photo, waLink, type Department, type Product } from '@remai/core';
import { Backdrop } from '../../components/backdrop';
import { DeskWords, LookWords } from '../../components/look-words';
import { ProductCard } from '../../components/product-card';
import { useCardWidth } from '../../components/product-grid';
import { Silk } from '../../components/silk';
import { useBagCount } from '../../lib/bag';
import { ambient } from '../../lib/ambient';
import { useTone } from '../../lib/tone';
import { openProduct } from '../../lib/morph';
import { useCurtain } from '../../lib/curtain';
import { type Shelf, useCatalog, useCategories, useDepartments, useFeatured, useProducts, useSettings } from '../../lib/data';
import { useWide } from '../../lib/wide';
import { completeLook, onSale, silkOf } from '../../lib/world';

const openShop = (p: Record<string, string>) => router.navigate({ pathname: '/shop', params: { ...p, t: String(Date.now()) } });
const LOOKS = 6;

export default function Home() {
  const { top, bottom } = useSafeAreaInsets();
  const settings = useSettings().data;
  const featured = useFeatured();
  const catalog = useCatalog();
  const shelves = useCategories().data;
  const offers = useProducts({ offers: true }).data?.pages[0]?.slice(0, 8) ?? NONE;
  const doors = useDepartments();
  const open = useCurtain((s) => s.open);
  const n = useBagCount();
  const { wide, W, H, left, w } = useWide(), frame = useMemo(() => (wide ? { left, w } : undefined), [wide, left, w]);
  const [at, setAt] = useState(0);
  const [touched, setTouched] = useState(false);

  // The owner's picks, in the owner's order, each completed with different pieces.
  const looks = useMemo(() => {
    if (!catalog.data || !featured.data || !shelves) return null;
    const live = (l: Product[]) => l.filter((p) => p.images.length && onSale(p).length);
    const stars = live(featured.data).length ? live(featured.data) : live(catalog.data);
    const used = new Set<string>();
    return stars.slice(0, LOOKS).map((p) => ({ p, extras: completeLook(p, catalog.data, shelves, 2, used) }));
  }, [catalog.data, featured.data, shelves]);
  const sheets = useMemo(() => (looks ?? []).map(({ p }) => ({ uri: photo(p.images[0]), silk: silkOf(p), air: /\/look-[a-z]+\.webp$/.test(photo(p.images[0])) ? photo(p.images[0]).replace('.webp', '-map.webp') : undefined })), [looks]);

  const over = !!looks && at < looks.length; // a look is on screen, not the page under it
  useEffect(() => { useCurtain.setState({ photo: over }); }, [over]);
  const pull = useSharedValue(0);
  useEffect(() => { ambient(open && looks?.length ? photo(looks[Math.min(at, looks.length - 1)].p.images[0], true) : undefined); }, [looks, at, open]);
  const [jump, setJump] = useState<{ to: number }>();
  const turned = (i: number) => startTransition(() => { setTouched(true); setAt(i); }); // the sheet in the air comes first
  const turnTo = (i: number) => { if (i === at) return; setJump({ to: i }); if (Platform.OS !== 'web') turned(i); };
  const open_ = (i: number) => openProduct(looks![i].p.id, wide || typeof document === 'undefined' ? null : document.querySelector('[data-silk]'));
  // The page underneath waits until she is in: its photographs would only slow the first look down.
  const [under, setUnder] = useState(false);
  useEffect(() => { if (!open || under) return; const t = setTimeout(() => startTransition(() => setUnder(true)), 700); return () => clearTimeout(t); }, [open, under]);
  const words = useAnimatedStyle(() => ({ opacity: Math.max(0, 1 - pull.value * 5), transform: [{ translateY: -pull.value * 120 }] }));

  // The room around the last sheet leaves with it, and the page comes up in its place.
  const lit = useSharedValue(1); useEffect(() => { lit.value = withTiming(over ? 1 : 0, { duration: 500 }); }, [over, lit]);
  const room = useAnimatedStyle(() => ({ opacity: lit.value }));

  // Pulling down at the top of the page brings the last sheet back over it.
  const y = useRef(0), from = useRef(0);
  const back = () => { if (looks?.length) turnTo(looks.length - 1); };
  const hands = { onTouchStart: (e: GestureResponderEvent) => { from.current = y.current <= 0 ? e.nativeEvent.pageY : Infinity; }, onTouchEnd: (e: GestureResponderEvent) => { if (y.current <= 0 && e.nativeEvent.pageY - from.current > 70) back(); }, onWheel: (e: { deltaY: number }) => { if (y.current <= 0 && e.deltaY < -20) back(); } };

  const broken = catalog.isError || featured.isError || (!!looks && !looks.length);
  useEffect(() => { if (broken) useCurtain.setState({ ready: true }); }, [broken]); // nothing to wait for
  const failed = catalog.isError ? catalog : featured.isError ? featured : null;
  const fresh = catalog.data?.slice(0, 8) ?? NONE;
  const note = settings && !settings.is_open ? 'المتجر مقفول مؤقتاً. تقدري تتفرجي وتجهّزي سلتك.'
    : settings?.announcement || (settings?.free_shipping_over ? `الشحن مجاني للطلبات من ${money(settings.free_shipping_over)}` : '');
  const look = over ? looks[at] : null;
  const tone = useTone(looks?.length ? photo(looks[Math.min(at, looks.length - 1)].p.images[0], true) : undefined);
  const ink = c.ink;

  return (
    <View style={{ flex: 1, overflow: 'hidden', backgroundColor: c.tissue }}>
      {failed ? <View style={{ paddingTop: top + 90 }}><Failed error={failed.error} retry={() => failed.refetch()} /></View> : !looks ? <View style={{ paddingTop: top + 140 }}><Loading /></View> : (
        <ScrollView {...hands} onScroll={(e) => { y.current = e.nativeEvent.contentOffset.y; }} scrollEventThrottle={16} showsVerticalScrollIndicator={false} accessibilityElementsHidden={over} importantForAccessibility={over ? 'no-hide-descendants' : 'auto'} aria-hidden={over}
          contentContainerStyle={{ paddingTop: wide ? top + 40 : top + 74, paddingBottom: wide ? 70 : 110 + bottom, gap: wide ? 84 : 46 }}>
          {under || !over ? <Under note={note} doors={doors} all={catalog.data} shelves={shelves} offers={offers} fresh={fresh} days={settings?.return_days} whatsapp={settings?.whatsapp} /> : null}
        </ScrollView>
      )}

      {wide && sheets.length ? <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }, room]}><Backdrop uri={photo(looks![Math.min(at, looks!.length - 1)].p.images[0], true)} frame={frame} /></Animated.View> : null}
      {sheets.length ? <Silk frame={frame} sheets={sheets} at={at} jump={jump} alive={open} onReady={() => useCurtain.setState({ ready: true })} onAt={turned} onPull={(k) => { pull.value = k; }} onTap={open_} /> : null}
      {look && wide && open && !touched ? <Animated.View pointerEvents="none" style={[{ position: 'absolute', bottom: 26, left, width: w, alignItems: 'center' }, words]}><View style={{ backgroundColor: 'rgba(255,250,248,0.86)', borderRadius: 20, paddingHorizontal: 20, paddingVertical: 7 }}><Txt color={c.ink}>اسحبي الصورة بالماوس، أو لفّي العجلة</Txt></View></Animated.View> : null}
      {look && wide ? (
        <Animated.View pointerEvents="box-none" style={[{ position: 'absolute', top: 76, bottom: 0, left: left + w + W * 0.06, right: '6%', justifyContent: 'center', gap: H > 760 ? 54 : 30 }, words]}>
          <DeskWords key={look.p.id} {...look} go={open} onOpen={() => open_(at)} W={W} />
          <View style={{ flexDirection: 'row', gap: 10 }}>{looks!.map((l, i) => (
            <Press key={l.p.id} accessibilityRole="button" accessibilityLabel={`طلّة ${l.p.name}`} accessibilityState={{ selected: i === at }} onPress={() => turnTo(i)} style={{ gap: 7, opacity: i === at ? 1 : 0.6 }}>
              <Photo path={l.p.images[0]} small contentPosition="top" style={{ width: 50, height: 66, borderRadius: 3 }} /><View style={{ height: 2, borderRadius: 1, backgroundColor: i === at ? c.goldLight : 'transparent' }} />
            </Press>
          ))}</View>
        </Animated.View>
      ) : look ? (
        <>
          <LinearGradient pointerEvents="none" colors={['rgba(252,244,242,0)', 'rgba(252,244,242,0.86)']} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 118 + bottom }} />
          <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '52%' }, words]}><LinearGradient colors={[tone.clear, tone.deep] as [string, string]} locations={[0, 0.66]} style={{ flex: 1 }} /></Animated.View>
          <Animated.View pointerEvents="box-none" style={[{ position: 'absolute', left: 0, right: 0, bottom: 78 + bottom }, words]}><LookWords key={look.p.id} {...look} go={open} onOpen={() => open_(at)} hint={!touched && at === 0} /></Animated.View>
          <View pointerEvents="none" style={{ position: 'absolute', right: 10, top: '36%', gap: 7 }}>{looks!.map((l, i) => <View key={l.p.id} style={{ width: 2, height: i === at ? 26 : 10, borderRadius: 1, backgroundColor: c.ink, opacity: i === at ? 1 : 0.55 }} />)}</View>
        </>
      ) : null}

      {wide ? null : <><View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: top + 62, backgroundColor: over ? 'transparent' : c.tissue }}>{over ? <LinearGradient colors={['rgba(252,244,242,0.62)', 'rgba(252,244,242,0)']} style={{ height: top + 110 }} /> : null}</View>
      <View pointerEvents="box-none" style={{ position: 'absolute', top: top + 8, left: 12, right: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <IconButton icon={Search} label="دوّري" size={22} color={ink} onPress={() => router.navigate('/shop')} />
        <Pressable accessibilityRole="button" accessibilityLabel="ريماي، من الأول" onPress={() => turnTo(0)}><View {...({ dataSet: { mark: '' } } as object)}><Mark width={62} /></View></Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={`السلة، فيها ${n}`} onPress={() => router.navigate('/bag')}>
          <Pop beat={n}>
            <View style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><ShoppingBag size={22} color={ink} strokeWidth={1.6} /></View>
            {n ? <View style={{ position: 'absolute', top: 2, right: 0, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: c.velvet, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 }}><Txt style={{ fontFamily: font.medium, fontSize: 11, lineHeight: 17 }} color="#FFF">{n}</Txt></View> : null}
          </Pop>
        </Pressable>
      </View></>}
    </View>
  );
}

const NONE: Product[] = [];
/** The page under the last sheet. Kept apart so that turning a look never works it out again. */
const Under = memo(function Under({ note, doors, all, shelves, offers, fresh, days, whatsapp }: { note: string; doors: ReturnType<typeof useDepartments>; all?: Product[]; shelves?: Shelf[]; offers: Product[]; fresh: Product[]; days?: number; whatsapp?: string }) {
  const cw = useCardWidth(), { wide, pad, gap } = useWide();
  return (
    <>
          {note ? <Txt style={{ textAlign: 'center', marginBottom: -22, marginHorizontal: 20 }} color={c.accent}>{note}</Txt> : null}
          <View style={{ marginHorizontal: 16, marginVertical: -16 }}><InstallHint /></View>
          <Doors list={doors} all={all ?? NONE} of={(p) => shelves?.find((s) => s.id === p.category_id)?.department} />
          {offers.length ? (
            <View style={{ gap: 16 }}>
              <Head title="عروض" more="كل العروض" onPress={() => openShop({ offers: '1' })} />
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: wide ? gap : 10, paddingHorizontal: pad }}>{offers.map((p) => <ProductCard key={p.id} p={p} width={Math.round(cw * (wide ? 0.9 : 1.2))} />)}</ScrollView>
            </View>
          ) : null}
          <Promises days={days} />
          {fresh.length ? (
            <View style={{ gap: 16 }}>
              <Head title="وصل جديد" />
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: gap, rowGap: wide ? 44 : 28, paddingHorizontal: pad }}>{fresh.map((p) => <ProductCard key={p.id} p={p} width={cw} />)}</View>
              <Button title="اعرضي كل القطع" kind="outline" style={wide ? { alignSelf: 'center', paddingHorizontal: 60, marginTop: 20 } : { marginHorizontal: 16, marginTop: 10 }} onPress={() => openShop({})} />
            </View>
          ) : <Empty title="أول تشكيلة في الطريق" text="بنجهّز المنتجات دلوقتي. ارجعي قريب." />}
          {whatsapp ? <Button kind="plain" title="كلّمينا على واتساب" style={{ marginHorizontal: 16, marginTop: -24 }} onPress={() => Linking.openURL(waLink(whatsapp)).catch(notifyError)} /> : null}
    </>
  );
});

function Head({ title, more, onPress }: { title: string; more?: string; onPress?: () => void }) {
  const { wide, pad } = useWide();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', paddingHorizontal: wide ? pad : 18 }}>
      <Txt v="hero" color={c.ink} style={wide ? { fontSize: 52, lineHeight: 74 } : { fontSize: 32, lineHeight: 46 }}>{title}</Txt>
      {more ? <Pressable accessibilityRole="link" hitSlop={12} onPress={onPress}><Txt color={c.accent} v="strong">{more}</Txt></Pressable> : null}
    </View>
  );
}

/** One photograph for each department that has something in it. An odd one at the start takes the whole row. */
function Doors({ list, all, of }: { list: ReturnType<typeof useDepartments>; all: Product[]; of: (p: Product) => Department | undefined }) {
  const { wide: desk, H } = useWide();
  if (!list.length) return null;
  return (
    <View style={{ flexDirection: 'row', flexWrap: desk ? 'nowrap' : 'wrap', gap: 4, paddingHorizontal: 4 }}>
      {list.map((d, i) => {
        const mine = all.filter((p) => of(p) === d.key && p.images.length), face = (mine.find((p) => !p.featured) ?? mine[0])?.images[0] ?? d.face, wide = list.length % 2 === 1 && !i;
        return (
          <Press key={d.key} depth={0.985} accessibilityRole="link" accessibilityLabel={d.name} onPress={() => openShop({ department: d.key })} style={{ flexBasis: desk ? 0 : wide ? '100%' : '45%', flexGrow: 1, height: desk ? Math.round(H * 0.72) : 260, overflow: 'hidden', backgroundColor: c.line }}>
            <View {...({ dataSet: { photo: '' } } as object)} style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}><Photo path={face} contentPosition="top" style={{ width: '100%', height: '100%' }} /></View>
            <LinearGradient colors={['rgba(252,244,242,0)', 'rgba(252,244,242,0.94)']} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '50%' }} />
            <Txt v="title" color={c.ink} style={[{ position: 'absolute', bottom: 12, right: 16, left: 12 }, desk && { fontFamily: font.light, fontSize: 38, lineHeight: 56, bottom: 22, right: 26 }]}>{d.name}</Txt>
          </Press>
        );
      })}
    </View>
  );
}

function Promises({ days }: { days?: number }) {
  const { wide, pad } = useWide();
  const list = [['ادفعي لما تستلمي', 'مش هتدفعي أي حاجة قبل ما الطلب يوصل لحد عندك.'], ['بنكلمك قبل ما نشحن', 'بنأكّد معاكي المقاس واللون والعنوان بالتليفون.'], ...(days ? [[`معاكي ${days} يوم`, 'لو القطعة ما عجبتكيش، اطلبي استرجاعها من التطبيق نفسه.']] : [])];
  return (
    <View style={[{ backgroundColor: c.box, paddingVertical: 44, paddingHorizontal: 24, gap: 26 }, wide && { flexDirection: 'row', gap: 60, paddingVertical: 72, paddingHorizontal: pad }]}>
      {list.map(([a, b]) => <View key={a} style={[{ gap: 2 }, wide && { flex: 1 }]}><Txt v="title" color={c.accent}>{a}</Txt><Txt color={c.muted}>{b}</Txt></View>)}
    </View>
  );
}
