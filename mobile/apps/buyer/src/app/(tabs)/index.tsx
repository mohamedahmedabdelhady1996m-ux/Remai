import { memo, startTransition, useEffect, useMemo, useRef, useState } from 'react';
import { Linking, Platform, Pressable, ScrollView, View, type GestureResponderEvent } from 'react-native';
import { router } from 'expo-router';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { useAnimatedStyle, useSharedValue } from '@remai/core/src/anim';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Search, ShoppingBag } from '@remai/core/src/icons';
import { Button, Empty, Failed, IconButton, InstallHint, Loading, Photo, Pop, Press, Txt, c, font, money, notifyError, photo, waLink, type Department, type Product } from '@remai/core';
import { LookWords } from '../../components/look-words';
import { ProductCard } from '../../components/product-card';
import { useCardWidth } from '../../components/product-grid';
import { Silk } from '../../components/silk';
import { useBagCount } from '../../lib/bag';
import { ambient } from '../../lib/ambient';
import { openProduct } from '../../lib/morph';
import { useCurtain } from '../../lib/curtain';
import { type Shelf, useCatalog, useCategories, useDepartments, useFeatured, useProducts, useSettings } from '../../lib/data';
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
  const open_ = (i: number) => openProduct(looks![i].p.id, typeof document === 'undefined' ? null : document.querySelector('[data-silk]'));
  // The page underneath waits until she is in: its photographs would only slow the first look down.
  const [under, setUnder] = useState(false);
  useEffect(() => { if (!open || under) return; const t = setTimeout(() => startTransition(() => setUnder(true)), 700); return () => clearTimeout(t); }, [open, under]);
  const words = useAnimatedStyle(() => ({ opacity: Math.max(0, 1 - pull.value * 5), transform: [{ translateY: -pull.value * 120 }] }));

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
  const ink = over ? '#FFF' : c.ink;

  return (
    <View style={{ flex: 1, overflow: 'hidden', backgroundColor: c.tissue }}>
      {failed ? <View style={{ paddingTop: top + 90 }}><Failed error={failed.error} retry={() => failed.refetch()} /></View> : !looks ? <View style={{ paddingTop: top + 140 }}><Loading /></View> : (
        <ScrollView {...hands} onScroll={(e) => { y.current = e.nativeEvent.contentOffset.y; }} scrollEventThrottle={16} showsVerticalScrollIndicator={false} accessibilityElementsHidden={over} importantForAccessibility={over ? 'no-hide-descendants' : 'auto'} aria-hidden={over}
          contentContainerStyle={{ paddingTop: top + 74, paddingBottom: 110 + bottom, gap: 46 }}>
          {under || !over ? <Under note={note} doors={doors} all={catalog.data} shelves={shelves} offers={offers} fresh={fresh} days={settings?.return_days} whatsapp={settings?.whatsapp} /> : null}
        </ScrollView>
      )}

      {sheets.length ? <Silk sheets={sheets} at={at} jump={jump} alive={open} peek={open && !touched} onReady={() => useCurtain.setState({ ready: true })} onAt={turned} onPull={(k) => { pull.value = k; }} onTap={open_} /> : null}
      {look ? (
        <>
          <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '52%' }, words]}><LinearGradient colors={['rgba(30,6,14,0)', 'rgba(30,6,14,0.34)', 'rgba(30,6,14,0.74)']} locations={[0, 0.45, 1]} style={{ flex: 1 }} /></Animated.View>
          <Animated.View pointerEvents="box-none" style={[{ position: 'absolute', left: 0, right: 0, bottom: 78 + bottom }, words]}><LookWords key={look.p.id} {...look} go={open} onOpen={() => open_(at)} hint={!touched && at === 0} /></Animated.View>
          <View pointerEvents="none" style={{ position: 'absolute', right: 10, top: '36%', gap: 7 }}>{looks!.map((l, i) => <View key={l.p.id} style={{ width: 2, height: i === at ? 26 : 10, borderRadius: 1, backgroundColor: '#FFF', opacity: i === at ? 1 : 0.55 }} />)}</View>
        </>
      ) : null}

      <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: top + 62, backgroundColor: over ? 'transparent' : c.tissue }}>{over ? <LinearGradient colors={['rgba(30,6,14,0.34)', 'rgba(30,6,14,0)']} style={{ height: top + 110 }} /> : null}</View>
      <View pointerEvents="box-none" style={{ position: 'absolute', top: top + 8, left: 12, right: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <IconButton icon={Search} label="دوّري" size={22} color={ink} onPress={() => router.navigate('/shop')} />
        <Pressable accessibilityRole="button" accessibilityLabel="ريماي، من الأول" onPress={() => turnTo(0)}><Image source={require('../../../assets/mark-small.webp')} tintColor={over ? '#FFF' : c.goldInk} contentFit="contain" style={{ width: 62, height: 47 }} /></Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={`السلة، فيها ${n}`} onPress={() => router.navigate('/bag')}>
          <Pop beat={n}>
            <View style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><ShoppingBag size={22} color={ink} strokeWidth={1.6} /></View>
            {n ? <View style={{ position: 'absolute', top: 2, right: 0, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: c.velvet, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 }}><Txt style={{ fontFamily: font.medium, fontSize: 11, lineHeight: 17 }} color="#FFF">{n}</Txt></View> : null}
          </Pop>
        </Pressable>
      </View>
    </View>
  );
}

const NONE: Product[] = [];
/** The page under the last sheet. Kept apart so that turning a look never works it out again. */
const Under = memo(function Under({ note, doors, all, shelves, offers, fresh, days, whatsapp }: { note: string; doors: ReturnType<typeof useDepartments>; all?: Product[]; shelves?: Shelf[]; offers: Product[]; fresh: Product[]; days?: number; whatsapp?: string }) {
  const cw = useCardWidth();
  return (
    <>
          {note ? <Txt style={{ textAlign: 'center', marginBottom: -22, marginHorizontal: 20 }} color={c.accent}>{note}</Txt> : null}
          <View style={{ marginHorizontal: 16, marginVertical: -16 }}><InstallHint /></View>
          <Doors list={doors} all={all ?? NONE} of={(p) => shelves?.find((s) => s.id === p.category_id)?.department} />
          {offers.length ? (
            <View style={{ gap: 16 }}>
              <Head title="عروض" more="كل العروض" onPress={() => openShop({ offers: '1' })} />
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingHorizontal: 16 }}>{offers.map((p) => <ProductCard key={p.id} p={p} width={Math.round(cw * 1.2)} />)}</ScrollView>
            </View>
          ) : null}
          <Promises days={days} />
          {fresh.length ? (
            <View style={{ gap: 16 }}>
              <Head title="وصل جديد" />
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 12, rowGap: 28, paddingHorizontal: 16 }}>{fresh.map((p) => <ProductCard key={p.id} p={p} width={cw} />)}</View>
              <Button title="اعرضي كل القطع" kind="outline" style={{ marginHorizontal: 16, marginTop: 10 }} onPress={() => openShop({})} />
            </View>
          ) : <Empty title="أول تشكيلة في الطريق" text="بنجهّز المنتجات دلوقتي. ارجعي قريب." />}
          {whatsapp ? <Button kind="plain" title="كلّمينا على واتساب" style={{ marginHorizontal: 16, marginTop: -24 }} onPress={() => Linking.openURL(waLink(whatsapp)).catch(notifyError)} /> : null}
    </>
  );
});

function Head({ title, more, onPress }: { title: string; more?: string; onPress?: () => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', paddingHorizontal: 18 }}>
      <Txt v="hero" color={c.ink} style={{ fontSize: 32, lineHeight: 46 }}>{title}</Txt>
      {more ? <Pressable accessibilityRole="link" hitSlop={12} onPress={onPress}><Txt color={c.accent} v="strong">{more}</Txt></Pressable> : null}
    </View>
  );
}

/** One photograph for each department that has something in it. An odd one at the start takes the whole row. */
function Doors({ list, all, of }: { list: ReturnType<typeof useDepartments>; all: Product[]; of: (p: Product) => Department | undefined }) {
  if (!list.length) return null;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4, paddingHorizontal: 4 }}>
      {list.map((d, i) => {
        const mine = all.filter((p) => of(p) === d.key && p.images.length), face = (mine.find((p) => !p.featured) ?? mine[0])?.images[0] ?? d.face, wide = list.length % 2 === 1 && !i;
        return (
          <Press key={d.key} depth={0.985} accessibilityRole="link" accessibilityLabel={d.name} onPress={() => openShop({ department: d.key })} style={{ flexBasis: wide ? '100%' : '45%', flexGrow: 1, height: 260, overflow: 'hidden', backgroundColor: c.line }}>
            <Photo path={face} style={{ position: 'absolute', inset: 0 }} />
            <LinearGradient colors={['rgba(30,6,14,0)', 'rgba(30,6,14,0.62)']} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '50%' }} />
            <Txt v="title" color="#FFF" style={{ position: 'absolute', bottom: 12, right: 16, left: 12 }}>{d.name}</Txt>
          </Press>
        );
      })}
    </View>
  );
}

function Promises({ days }: { days?: number }) {
  const list = [['ادفعي لما تستلمي', 'مش هتدفعي أي حاجة قبل ما الطلب يوصل لحد عندك.'], ['بنكلمك قبل ما نشحن', 'بنأكّد معاكي المقاس واللون والعنوان بالتليفون.'], ...(days ? [[`معاكي ${days} يوم`, 'لو القطعة ما عجبتكيش، اطلبي استرجاعها من التطبيق نفسه.']] : [])];
  return (
    <View style={{ backgroundColor: c.box, paddingVertical: 44, paddingHorizontal: 24, gap: 26 }}>
      {list.map(([a, b]) => <View key={a} style={{ gap: 2 }}><Txt v="title" color={c.goldLight}>{a}</Txt><Txt color="#E9D3CF">{b}</Txt></View>)}
    </View>
  );
}
