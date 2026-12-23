import { Pressable, ScrollView, View } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Gem, Handbag, Shirt, SprayCan } from '@remai/core/src/icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DEPARTMENTS, Empty, InstallHint, Txt, c, money, type Department, type Product } from '@remai/core';
import { ProductCard } from '../../components/product-card';
import { ProductGrid, useCardWidth } from '../../components/product-grid';
import { useFeatured, useProducts, useSettings } from '../../lib/data';

const ICONS = { clothing: Shirt, accessories: Gem, shoes_bags: Handbag, beauty: SprayCan };
const openShop = (p: Record<string, string>) => router.navigate({ pathname: '/shop', params: { ...p, t: String(Date.now()) } });

export default function Home() {
  const { top } = useSafeAreaInsets();
  const settings = useSettings().data;
  const featured = useFeatured().data ?? [];
  const latest = useProducts({});
  const offers = useProducts({ offers: true }).data?.pages[0]?.slice(0, 8) ?? [];
  const note = settings && !settings.is_open ? 'المتجر مقفول مؤقتاً. تقدري تتفرجي وتجهّزي سلتك.'
    : settings?.announcement || (settings?.free_shipping_over ? `الشحن مجاني للطلبات من ${money(settings.free_shipping_over)}` : '');

  const header = (
    <View style={{ gap: 24 }}>
      <View style={{ backgroundColor: c.box, paddingTop: top + 20, paddingBottom: 26, alignItems: 'center', gap: 12 }}>
        <Image source={require('../../../assets/mark.png')} accessibilityLabel="ريماي" style={{ width: 178, height: 134 }} contentFit="contain" priority="high" />
        <Image source={require('../../../assets/word.png')} style={{ width: 128, height: 32 }} contentFit="contain" accessible={false} />
        <Txt color="#E9D9D4" style={{ textAlign: 'center', paddingHorizontal: 32 }}>لبس وإكسسوارات وجمال لكل ستّ وبنت</Txt>
        <View style={{ alignSelf: 'stretch', flexDirection: 'row', paddingHorizontal: 12, paddingTop: 10 }}>
          {DEPARTMENTS.map((d) => <DepartmentButton key={d.key} d={d.key} name={d.name} />)}
        </View>
      </View>
      {note ? <View style={{ backgroundColor: c.goldLight, marginTop: -24, paddingVertical: 9, paddingHorizontal: 16 }}><Txt style={{ textAlign: 'center' }}>{note}</Txt></View> : null}
      <View style={{ marginHorizontal: 16, marginVertical: -4 }}><InstallHint /></View>
      <Strip title="اختيارات ريماي" list={featured} />
      <Strip title="عروض" list={offers} more={() => openShop({ offers: '1' })} />
      {latest.data?.pages[0]?.length ? <Txt v="title" style={{ paddingHorizontal: 16 }}>وصل جديد</Txt> : null}
    </View>
  );
  return <ProductGrid query={latest} header={header} empty={<Empty title="أول تشكيلة في الطريق" text="بنجهّز المنتجات دلوقتي. ارجعي قريب." />} />;
}

function DepartmentButton({ d, name }: { d: Department; name: string }) {
  const I = ICONS[d];
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={name} onPress={() => openShop({ department: d })} style={({ pressed }) => ({ flex: 1, alignItems: 'center', gap: 6, opacity: pressed ? 0.6 : 1 })}>
      <View style={{ width: 56, height: 56, borderRadius: 28, borderWidth: 1.2, borderColor: c.gold, alignItems: 'center', justifyContent: 'center' }}><I size={24} color={c.goldLight} strokeWidth={1.5} /></View>
      <Txt v="small" color="#FFF" style={{ textAlign: 'center' }}>{name}</Txt>
    </Pressable>
  );
}

function Strip({ title, list, more }: { title: string; list: Product[]; more?: () => void }) {
  const w = useCardWidth();
  if (!list.length) return null;
  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16 }}>
        <Txt v="title">{title}</Txt>
        {more ? <Pressable accessibilityRole="link" hitSlop={12} onPress={more}><Txt color={c.goldInk} v="strong">كل العروض</Txt></Pressable> : null}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingHorizontal: 16 }}>
        {list.map((p) => <ProductCard key={p.id} p={p} width={Math.round(w * 0.88)} />)}
      </ScrollView>
    </View>
  );
}
