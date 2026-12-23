import { useState } from 'react';
import { Pressable, ScrollView, Share, View, useWindowDimensions } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Heart, Share2, ShoppingBag } from '@remai/core/src/icons';
import { Bar, Button, Chip, Failed, IconButton, Loading, Page, Photo, Stepper, Txt, c, money, notify, type Product } from '@remai/core';
import { Price, inStock } from '../../components/product-card';
import { useBag, useBagCount } from '../../lib/bag';
import { useProduct, useSettings } from '../../lib/data';

export default function ProductScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useProduct(id);
  const liked = useBag((s) => s.liked.includes(id));
  const like = useBag((s) => s.like);
  const n = useBagCount();
  return (
    <View style={{ flex: 1 }}>
      <Bar back title="" right={<>
        {q.data ? <IconButton icon={Share2} label="شاركي القطعة" color="#FFF" onPress={() => Share.share({ message: `${q.data.name} من ريماي بـ ${money(q.data.price)}` }).catch(() => {})} /> : null}
        <Pressable accessibilityRole="button" accessibilityLabel={liked ? 'شيليها من المفضلة' : 'ضيفيها للمفضلة'} accessibilityState={{ selected: liked }} onPress={() => like(id)} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
          <Heart size={22} color={liked ? c.goldLight : '#FFF'} fill={liked ? c.goldLight : 'none'} />
        </Pressable>
        <IconButton icon={ShoppingBag} label={`السلة، فيها ${n}`} color={n ? c.goldLight : '#FFF'} onPress={() => router.navigate('/bag')} />
      </>} />
      {q.data ? <Details key={q.data.id} p={q.data} /> : q.isError ? <Failed error={q.error} retry={() => q.refetch()} /> : <Loading />}
    </View>
  );
}

function Details({ p }: { p: Product }) {
  const w = Math.min(useWindowDimensions().width, 560);
  const settings = useSettings().data;
  const add = useBag((s) => s.add);
  const variants = p.product_variants.filter((v) => v.active).sort((a, b) => a.sort - b.sort);
  const colors = [...new Set(variants.map((v) => v.color).filter(Boolean))];
  const sizes = [...new Set(variants.map((v) => v.size).filter(Boolean))];
  const [color, setColor] = useState(colors.length === 1 ? colors[0] : '');
  const [size, setSize] = useState(sizes.length === 1 ? sizes[0] : '');
  const [qty, setQty] = useState(1);
  const [page, setPage] = useState(0);
  const pick = variants.find((v) => v.color === color && v.size === size);
  const has = (cl: string, sz: string) => variants.some((v) => v.stock > 0 && (!cl || v.color === cl) && (!sz || v.size === sz));
  const sold = !inStock(p);
  const addToBag = () => {
    if (colors.length && !color) return notify('اختاري اللون الأول.', true);
    if (sizes.length && !size) return notify('اختاري المقاس الأول.', true);
    if (!pick || pick.stock < 1) return notify('الاختيار ده خلص. جرّبي مقاس أو لون تاني.', true);
    add({ variantId: pick.id, productId: p.id, qty: Math.min(qty, pick.stock) }, pick.stock);
    notify('اتضافت للسلة');
  };
  return (
    <Page bg={c.paper} footer={<Button title={sold ? 'خلصت' : 'ضيفيها للسلة'} icon={sold ? undefined : ShoppingBag} disabled={sold} onPress={addToBag} />}>
      <View style={{ margin: -16, marginBottom: 0 }}>
        <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} scrollEventThrottle={64}
          onScroll={(e) => { const x = Math.abs(e.nativeEvent.contentOffset.x); setPage(Math.round(x / w)); }}>
          {(p.images.length ? p.images : ['']).map((im, i) => <Photo key={im || i} path={im} style={{ width: w, height: Math.round(w * 1.15) }} accessibilityLabel={`${p.name}، صورة ${i + 1}`} />)}
        </ScrollView>
        {p.images.length > 1 ? (
          <View style={{ position: 'absolute', bottom: 12, alignSelf: 'center', flexDirection: 'row', gap: 6 }}>
            {p.images.map((im, i) => <View key={im} style={{ width: i === page ? 20 : 7, height: 7, borderRadius: 4, backgroundColor: i === page ? c.goldLight : 'rgba(0,0,0,0.35)' }} />)}
          </View>
        ) : null}
      </View>
      <View style={{ gap: 4 }}><Txt v="title" accessibilityRole="header">{p.name}</Txt><Price p={p} big /></View>
      {colors.length ? <Choice label="اللون">{colors.map((x) => <Chip key={x} title={x} on={x === color} disabled={!has(x, '')} onPress={() => { setColor(x); setQty(1); if (size && !has(x, size)) setSize(''); }} />)}</Choice> : null}
      {sizes.length ? <Choice label="المقاس">{sizes.map((x) => <Chip key={x} title={x} on={x === size} disabled={!has(color, x)} onPress={() => { setSize(x); setQty(1); }} />)}</Choice> : null}
      {!sold ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <Stepper value={qty} max={Math.min(pick?.stock ?? 20, 20)} onChange={setQty} />
          {pick && pick.stock > 0 && pick.stock <= 3 ? <Txt color={c.rose}>فاضل {pick.stock} بس</Txt> : null}
        </View>
      ) : null}
      {p.description ? <Txt style={{ lineHeight: 27 }}>{p.description}</Txt> : null}
      <Txt v="small">الدفع عند الاستلام، والاستبدال والاسترجاع خلال {settings?.return_days ?? 14} يوم من الاستلام.</Txt>
    </Page>
  );
}
function Choice({ label, children }: { label: string; children: React.ReactNode }) {
  return <View style={{ gap: 8 }}><Txt v="strong">{label}</Txt><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{children}</View></View>;
}
