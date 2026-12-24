import { useMemo, useState } from 'react';
import { Linking, Platform, Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { Image } from 'expo-image';
import Animated, { interpolate, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Search, ShoppingBag } from '@remai/core/src/icons';
import { Button, Empty, Failed, IconButton, InstallHint, Loading, Photo, Pop, Press, Txt, c, font, money, notifyError, waLink, type Department, type Product } from '@remai/core';
import { Dots, Look } from '../../components/look';
import { ProductCard } from '../../components/product-card';
import { useCardWidth } from '../../components/product-grid';
import { useBagCount } from '../../lib/bag';
import { useCatalog, useCategories, useDepartments, useFeatured, useProducts, useSettings } from '../../lib/data';
import { useCurtain } from '../../lib/curtain';
import { DEPARTMENT_WORLD, completeLook, cutOf, onSale } from '../../lib/world';

const openShop = (p: Record<string, string>) => router.navigate({ pathname: '/shop', params: { ...p, t: String(Date.now()) } });
const LOOKS = 5;

export default function Home() {
  const { top } = useSafeAreaInsets();
  const settings = useSettings().data;
  const featured = useFeatured();
  const catalog = useCatalog();
  const shelves = useCategories().data;
  const offers = useProducts({ offers: true }).data?.pages[0]?.slice(0, 8) ?? [];
  const doors = useDepartments();
  const open = useCurtain((s) => s.open);
  const n = useBagCount();
  const [box, setBox] = useState({ w: 0, h: 0 });
  const cw = useCardWidth();
  const y = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => { y.value = e.contentOffset.y; });

  // The owner's picks lead, clothes first. Each is completed with different pieces.
  const looks = useMemo(() => {
    if (!catalog.data || !featured.data || !shelves) return null;
    const clothes = (p: Product) => shelves.find((s) => s.id === p.category_id)?.department === 'clothing';
    const live = (l: Product[]) => l.filter((p) => p.images.length && onSale(p).length);
    let stars = live(featured.data);
    if (stars.some(clothes)) stars = stars.filter(clothes);
    if (!stars.length) stars = live(catalog.data);
    stars = [...stars].sort((a, b) => Number(!!cutOf(b)) - Number(!!cutOf(a))).slice(0, LOOKS);
    const used = new Set<string>();
    return stars.map((p) => ({ p, extras: cutOf(p) ? completeLook(p, catalog.data, shelves, 3, used) : completeLook(p, catalog.data, shelves, 2, used) }));
  }, [catalog.data, featured.data, shelves]);

  const stops = Array.from({ length: (looks?.length ?? 0) + 1 }, (_, i) => i * box.h), end = stops[stops.length - 1];
  const bar = useAnimatedStyle(() => ({ opacity: interpolate(y.value, [end - 90, end - 20], [0, 1], 'clamp') }));

  const failed = catalog.isError ? catalog : featured.isError ? featured : null;
  const fresh = catalog.data?.slice(0, 8) ?? [];
  const note = settings && !settings.is_open ? 'المتجر مقفول مؤقتاً. تقدري تتفرجي وتجهّزي سلتك.'
    : settings?.announcement || (settings?.free_shipping_over ? `الشحن مجاني للطلبات من ${money(settings.free_shipping_over)}` : '');

  return (
    <View style={{ flex: 1, overflow: 'hidden', backgroundColor: c.tissue }} onLayout={(e) => { const { width: w, height: h } = e.nativeEvent.layout; if (w !== box.w || h !== box.h) setBox({ w, h }); }}>
      {failed ? <View style={{ paddingTop: top + 90 }}><Failed error={failed.error} retry={() => failed.refetch()} /></View> : !looks || !box.h ? <View style={{ paddingTop: top + 140 }}><Loading /></View> : (
        <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16} showsVerticalScrollIndicator={false} decelerationRate="fast"
          snapToOffsets={Platform.OS === 'web' ? undefined : stops} snapToEnd={false} style={{ flex: 1, scrollSnapType: 'y proximity' } as object}>
          {looks.map((l, i) => <Look key={l.p.id} {...l} i={i} y={y} width={box.w} height={box.h} top={top} open={open} />)}
          <View style={{ backgroundColor: c.tissue, paddingTop: looks.length ? 26 + top + 64 : top + 110, paddingBottom: 40, gap: 38, scrollSnapAlign: 'start' } as object}>
            {note ? <View style={{ marginHorizontal: 16, borderRadius: 26, backgroundColor: c.velvet, paddingVertical: 14, paddingHorizontal: 18 }}><Txt v="strong" color="#FFF" style={{ textAlign: 'center' }}>{note}</Txt></View> : null}
            <View style={{ marginHorizontal: 16, marginVertical: -12 }}><InstallHint /></View>
            <Doors list={doors} all={catalog.data ?? []} of={(p) => shelves?.find((s) => s.id === p.category_id)?.department} />
            {offers.length ? (
              <View style={{ gap: 14 }}>
                <Head title="عروض" more="كل العروض" onPress={() => openShop({ offers: '1' })} />
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingHorizontal: 16 }}>{offers.map((p) => <ProductCard key={p.id} p={p} width={Math.round(cw * 0.94)} />)}</ScrollView>
              </View>
            ) : null}
            <Promises days={settings?.return_days} />
            {fresh.length ? (
              <View style={{ gap: 14 }}>
                <Head title="وصل جديد" />
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 12, rowGap: 24, paddingHorizontal: 16 }}>{fresh.map((p) => <ProductCard key={p.id} p={p} width={cw} />)}</View>
                <Button title="اعرضي كل القطع" kind="outline" style={{ marginHorizontal: 16, marginTop: 10 }} onPress={() => openShop({})} />
              </View>
            ) : <Empty title="أول تشكيلة في الطريق" text="بنجهّز المنتجات دلوقتي. ارجعي قريب." />}
            {settings?.whatsapp ? <Button kind="plain" title="كلّمينا على واتساب" style={{ marginHorizontal: 16, marginTop: -24 }} onPress={() => Linking.openURL(waLink(settings.whatsapp)).catch(notifyError)} /> : null}
          </View>
        </Animated.ScrollView>
      )}
      {looks && looks.length > 1 && box.h ? <Dots n={looks.length} y={y} height={box.h} /> : null}
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, left: 0, right: 0, height: top + 60, backgroundColor: c.box }, bar]} />
      <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, alignItems: 'center' }}>
        <View style={{ width: 118, height: top + 84, borderBottomLeftRadius: 59, borderBottomRightRadius: 59, backgroundColor: c.box, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 10 }}>
          <Image source={require('../../../assets/mark.webp')} accessibilityLabel="ريماي" contentFit="contain" style={{ width: 84, height: 63 }} />
        </View>
      </View>
      <View pointerEvents="box-none" style={{ position: 'absolute', top: top + 8, left: 12, right: 12, flexDirection: 'row', justifyContent: 'space-between' }}>
        <View style={{ borderRadius: 22, backgroundColor: '#FFF' }}><IconButton icon={Search} label="دوّري" size={21} onPress={() => router.navigate('/shop')} /></View>
        <Pressable accessibilityRole="button" accessibilityLabel={`السلة، فيها ${n}`} onPress={() => router.navigate('/bag')}>
          <Pop beat={n}>
            <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: '#FFF', alignItems: 'center', justifyContent: 'center' }}><ShoppingBag size={21} color={c.ink} /></View>
            {n ? <View style={{ position: 'absolute', top: -4, right: -4, minWidth: 20, height: 20, borderRadius: 10, backgroundColor: c.velvet, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 }}><Txt style={{ fontFamily: font.bold, fontSize: 11.5, lineHeight: 18 }} color="#FFF">{n}</Txt></View> : null}
          </Pop>
        </Pressable>
      </View>
    </View>
  );
}

function Head({ title, more, onPress }: { title: string; more?: string; onPress?: () => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', paddingHorizontal: 18 }}>
      <Txt v="hero" color={c.ink}>{title}</Txt>
      {more ? <Pressable accessibilityRole="link" hitSlop={12} onPress={onPress}><Txt color={c.velvet} v="strong">{more}</Txt></Pressable> : null}
    </View>
  );
}

/** One poster for each department that has something in it. An odd one at the start takes the whole row. */
function Doors({ list, all, of }: { list: ReturnType<typeof useDepartments>; all: Product[]; of: (p: Product) => Department | undefined }) {
  if (!list.length) return null;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingHorizontal: 16 }}>
      {list.map((d, i) => {
        const w = DEPARTMENT_WORLD[d.key], mine = all.filter((p) => of(p) === d.key), cut = mine.map(cutOf).find(Boolean), wide = list.length % 2 === 1 && !i;
        return (
          <Press key={d.key} accessibilityRole="link" accessibilityLabel={d.name} onPress={() => openShop({ department: d.key })} style={{ flexBasis: wide ? '100%' : '45%', flexGrow: 1, height: 196, borderRadius: 30, overflow: 'hidden', backgroundColor: w.bg }}>
            <View style={{ position: 'absolute', width: 210, height: 210, borderRadius: 105, backgroundColor: w.glow, left: -40, bottom: -50 }} />
            {cut ? <Photo path={cut} small contentFit="contain" contentPosition="bottom" style={{ position: 'absolute', left: 6, bottom: -6, width: '74%', height: '78%', backgroundColor: 'transparent' }} /> : <Photo path={d.face} small style={{ position: 'absolute', left: 14, bottom: -14, width: 104, height: 136, borderRadius: 18, borderWidth: 4, borderColor: '#FFF', transform: [{ rotate: '-7deg' }] }} />}
            <Txt v="title" color={w.deep} style={{ position: 'absolute', top: 10, right: 16, left: 12, fontSize: 28, lineHeight: 34 }}>{d.name}</Txt>
          </Press>
        );
      })}
    </View>
  );
}

function Promises({ days }: { days?: number }) {
  const list = [['ادفعي لما تستلمي', 'مش هتدفعي أي حاجة قبل ما الطلب يوصل لحد عندك.'], ['بنكلمك قبل ما نشحن', 'بنأكّد معاكي المقاس واللون والعنوان بالتليفون.'], ...(days ? [[`معاكي ${days} يوم`, 'لو القطعة ما عجبتكيش، اطلبي استرجاعها من التطبيق نفسه.']] : [])];
  return (
    <View style={{ backgroundColor: c.box, paddingVertical: 34, paddingHorizontal: 22, gap: 22 }}>
      {list.map(([a, b]) => <View key={a} style={{ gap: 2 }}><Txt v="title" color={c.goldLight}>{a}</Txt><Txt color="#F3DCE2">{b}</Txt></View>)}
    </View>
  );
}
