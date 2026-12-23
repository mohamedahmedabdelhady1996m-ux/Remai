import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Plus, Shirt } from '@remai/core/src/icons';
import { Bar, Card, Chip, ChipRow, Empty, Photo, Tag, Txt, c, money, type Product } from '@remai/core';
import { PagedList, SearchBox } from '../../components/list';
import { useProducts } from '../../lib/data';

function Row({ p }: { p: Product }) {
  const n = p.product_variants.reduce((s, v) => s + (v.active ? v.stock : 0), 0);
  return (
    <Pressable accessibilityRole="link" onPress={() => router.push(`/product/${p.id}`)} style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}>
      <Card style={{ flexDirection: 'row', padding: 10, gap: 12, alignItems: 'center' }}>
        <Photo path={p.images[0]} small style={{ width: 60, height: 76, borderRadius: 8 }} />
        <View style={{ flex: 1 }}><Txt v="strong" numberOfLines={1}>{p.name}</Txt><Txt>{money(p.price)}</Txt><Txt v="small" color={n ? c.muted : c.rose}>{n ? `${n} قطعة في المخزون` : 'خلص من المخزون'}</Txt></View>
        {!p.active ? <Tag title="مخفي" tone="plain" /> : p.featured ? <Tag title="مختار" /> : null}
      </Card>
    </Pressable>
  );
}
export default function Products() {
  const [text, setText] = useState('');
  const [search, setSearch] = useState('');
  const [show, setShow] = useState<'all' | 'hidden'>('all');
  useEffect(() => { const t = setTimeout(() => setSearch(text), 350); return () => clearTimeout(t); }, [text]);
  const add = () => router.push('/product/new');
  return (
    <View style={{ flex: 1 }}>
      <Bar title="المنتجات" />
      <SearchBox value={text} onChange={setText} placeholder="اسم المنتج" />
      <PagedList query={useProducts(search, show)} id={(p) => p.id} render={(p) => <Row p={p} />}
        header={<ChipRow><Chip title="الكل" on={show === 'all'} onPress={() => setShow('all')} /><Chip title="المخفي" on={show === 'hidden'} onPress={() => setShow('hidden')} /></ChipRow>}
        empty={search || show === 'hidden' ? <Empty title="مفيش منتجات هنا" /> : <Empty icon={Shirt} title="لسه مفيش منتجات" text="ضيف أول منتج بصورته وسعره ومقاساته." action="ضيف منتج" onAction={add} />} />
      <Pressable accessibilityRole="button" accessibilityLabel="ضيف منتج" onPress={add} style={{ position: 'absolute', bottom: 18, end: 18, width: 60, height: 60, borderRadius: 30, backgroundColor: c.goldLight, borderWidth: 2, borderColor: c.box, alignItems: 'center', justifyContent: 'center' }}><Plus size={28} color={c.box} /></Pressable>
    </View>
  );
}
