import { Linking, Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Gem, Handbag, Shirt, SprayCan } from '@remai/core/src/icons';
import { Button, DEPARTMENTS, Empty, GiftTag, InstallHint, Photo, Press, Txt, c, money, notifyError, satin, waLink, type Department, type Product } from '@remai/core';
import { Cover } from '../../components/cover';
import { Price, ProductCard } from '../../components/product-card';
import { ProductGrid, useCardWidth } from '../../components/product-grid';
import { useCategories, useFeatured, useProducts, useSettings } from '../../lib/data';

const ICONS = { clothing: Shirt, accessories: Gem, shoes_bags: Handbag, beauty: SprayCan };
const openShop = (p: Record<string, string>) => router.navigate({ pathname: '/shop', params: { ...p, t: String(Date.now()) } });

export default function Home() {
  const settings = useSettings().data;
  const featured = useFeatured().data ?? [];
  const latest = useProducts({});
  const offers = useProducts({ offers: true }).data?.pages[0]?.slice(0, 8) ?? [];
  const cats = useCategories().data ?? [];
  const fresh = latest.data?.pages[0] ?? [];
  const faceOf = (d: Department) => fresh.find((p) => p.images.length && cats.find((x) => x.id === p.category_id)?.department === d)?.images[0];
  const note = settings && !settings.is_open ? 'المتجر مقفول مؤقتاً. تقدري تتفرجي وتجهّزي سلتك.'
    : settings?.announcement || (settings?.free_shipping_over ? `الشحن مجاني للطلبات من ${money(settings.free_shipping_over)}` : '');

  const header = (
    <View style={{ gap: 34 }}>
      <View style={{ backgroundColor: c.box }}>
        <Cover picks={featured} shop={() => openShop({})} />
        <Departments faceOf={faceOf} />
        {note ? <LinearGradient colors={satin} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={{ paddingVertical: 10, paddingHorizontal: 16 }}><Txt v="strong" color={c.box} style={{ textAlign: 'center' }}>{note}</Txt></LinearGradient> : null}
      </View>
      <View style={{ marginHorizontal: 16, marginVertical: -8 }}><InstallHint /></View>
      <Picks list={featured} />
      <GiftTag lines={[
        { title: 'ادفعي لما تستلمي', text: 'مش هتدفعي أي حاجة قبل ما الطلب يوصل لحد عندك.' },
        { title: 'بنكلمك قبل ما نشحن', text: 'بنأكّد معاكي المقاس واللون والعنوان بالتليفون.' },
        ...(settings?.return_days ? [{ title: `معاكي ${settings.return_days} يوم`, text: 'لو القطعة ما عجبتكيش، اطلبي استرجاعها من التطبيق نفسه.' }] : []),
      ]} />
      {settings?.whatsapp ? <Button kind="outline" title="كلّمينا على واتساب" style={{ marginHorizontal: 20, marginTop: -14, borderRadius: 28 }} onPress={() => Linking.openURL(waLink(settings.whatsapp)).catch(notifyError)} /> : null}
      <Strip title="عروض" list={offers} more={() => openShop({ offers: '1' })} />
      {fresh.length ? <Txt v="title" style={{ paddingHorizontal: 20, marginBottom: -18, fontSize: 32, lineHeight: 50 }}>وصل جديد</Txt> : null}
    </View>
  );
  return <ProductGrid query={latest} header={header} empty={<Empty title="أول تشكيلة في الطريق" text="بنجهّز المنتجات دلوقتي. ارجعي قريب." />} />;
}

/** Clothing leads; the other three stack beside it. Each door shows the newest piece behind it. */
function Departments({ faceOf }: { faceOf: (d: Department) => string | undefined }) {
  const [first, ...rest] = DEPARTMENTS;
  return (
    <View style={{ flexDirection: 'row', gap: 8, height: 336, paddingHorizontal: 12, paddingTop: 6, paddingBottom: 20 }}>
      <Door d={first.key} name={first.name} face={faceOf(first.key)} big />
      <View style={{ flex: 1, gap: 8 }}>{rest.map((x) => <Door key={x.key} d={x.key} name={x.name} face={faceOf(x.key)} />)}</View>
    </View>
  );
}
function Door({ d, name, face, big }: { d: Department; name: string; face?: string; big?: boolean }) {
  const I = ICONS[d];
  return (
    <Press accessibilityRole="link" accessibilityLabel={name} onPress={() => openShop({ department: d })} style={{ flex: big ? 1.25 : 1, borderRadius: 18, overflow: 'hidden', backgroundColor: '#1B1214' }}>
      {face ? <Photo path={face} small={!big} style={{ position: 'absolute', inset: 0 }} /> : <View style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center' }}><I size={big ? 54 : 30} color={c.gold} strokeWidth={1.2} /></View>}
      <LinearGradient colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.78)']} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: big ? '48%' : '90%' }} />
      <Txt v={big ? 'title' : 'heading'} color="#FFF" style={{ position: 'absolute', bottom: big ? 12 : 5, right: 14 }}>{name}</Txt>
    </Press>
  );
}

/** The owner's picks, large enough to look at, one swipe at a time. */
function Picks({ list }: { list: Product[] }) {
  const w = Math.min(useWindowDimensions().width, 560);
  if (!list.length) return null;
  const card = Math.round(w * 0.74);
  return (
    <View style={{ gap: 14 }}>
      <Txt v="title" style={{ paddingHorizontal: 20, fontSize: 32, lineHeight: 50 }}>اختيارات ريماي</Txt>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={card + 14} decelerationRate="fast" contentContainerStyle={{ gap: 14, paddingHorizontal: 20 }}>
        {list.map((p) => (
          <Press key={p.id} accessibilityRole="link" accessibilityLabel={`${p.name}، ${money(p.price)}`} onPress={() => router.push(`/product/${p.id}`)} style={{ width: card, height: Math.round(card * 1.36), borderRadius: 26, overflow: 'hidden', backgroundColor: c.line }}>
            <Photo path={p.images[1] ?? p.images[0]} style={{ position: 'absolute', inset: 0 }} />
            <LinearGradient colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.8)']} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '42%' }} />
            <View style={{ position: 'absolute', bottom: 16, left: 18, right: 18 }}><Txt v="title" color="#FFF" numberOfLines={1}>{p.name}</Txt><Price p={p} light /></View>
          </Press>
        ))}
      </ScrollView>
    </View>
  );
}

function Strip({ title, list, more }: { title: string; list: Product[]; more?: () => void }) {
  const w = useCardWidth();
  if (!list.length) return null;
  return (
    <View style={{ gap: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20 }}>
        <Txt v="title" style={{ fontSize: 32, lineHeight: 50 }}>{title}</Txt>
        {more ? <Pressable accessibilityRole="link" hitSlop={12} onPress={more}><Txt color={c.goldInk} v="strong">كل العروض</Txt></Pressable> : null}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingHorizontal: 20 }}>
        {list.map((p) => <ProductCard key={p.id} p={p} width={Math.round(w * 0.94)} />)}
      </ScrollView>
    </View>
  );
}
