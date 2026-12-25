import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Plus, Shirt } from '@remai/core/src/icons';
import { Bar, Button, Card, Chip, ChipRow, Empty, Photo, Tag, Txt, c, call, confirm, money, type Product } from '@remai/core';
import { PagedList, SearchBox } from '../../components/list';
import { useAction, useIsOwner, useProducts, useSamples } from '../../lib/data';
import { dropPhotos } from '../../lib/photos';

function Row({ p, sample }: { p: Product; sample: boolean }) {
  const n = p.product_variants.reduce((s, v) => s + (v.active ? v.stock : 0), 0);
  return (
    <Pressable accessibilityRole="link" onPress={() => router.push(`/product/${p.id}`)} style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}>
      <Card style={{ flexDirection: 'row', padding: 10, gap: 12, alignItems: 'center' }}>
        <Photo path={p.images[0]} small style={{ width: 60, height: 76, borderRadius: 8 }} />
        <View style={{ flex: 1 }}><Txt v="strong" numberOfLines={1}>{p.name}</Txt><Txt>{money(p.price)}</Txt><Txt v="small" color={n ? c.muted : c.rose}>{n ? `${n} قطعة في المخزون` : 'خلص من المخزون'}</Txt></View>
        {!p.active ? <Tag title="مخفي" tone="plain" /> : sample ? <Tag title="تجريبي" tone="plain" /> : p.featured ? <Tag title="مختار" /> : null}
      </Card>
    </Pressable>
  );
}
/** Sample products are there to show the store at work. They have no real stock, so they go before it opens. */
function Samples({ n }: { n: number }) {
  const { busy, run } = useAction();
  const clear = async () => {
    if (await confirm({ title: 'تمسح كل المنتجات التجريبية؟', text: `هيتمسح ${n} منتج تجريبي نهائي. المنتجات اللي ضفتها أو عدّلتها انت مش هتتمسح.`, yes: 'امسحهم كلهم', danger: true }))
      await run(async () => dropPhotos(await call<string[]>('delete_sample_products')), 'المنتجات التجريبية اتمسحت');
  };
  return (
    <Card style={{ marginHorizontal: 16 }}>
      <Txt v="heading">عندك {n} منتج تجريبي</Txt>
      <Txt color={c.muted}>علشان تشوف المتجر شغال. مالهمش مخزون حقيقي، فامسحهم قبل ما تفتح للعملاء. لو عدّلت واحد وحفظته، بيبقى منتجك.</Txt>
      <Button kind="danger" title="امسحهم كلهم" busy={busy} onPress={clear} />
    </Card>
  );
}
export default function Products() {
  const [text, setText] = useState('');
  const [search, setSearch] = useState('');
  const [show, setShow] = useState<'all' | 'hidden'>('all');
  useEffect(() => { const t = setTimeout(() => setSearch(text), 350); return () => clearTimeout(t); }, [text]);
  const samples = useSamples().data ?? [];
  const owner = useIsOwner();
  const add = () => router.push('/product/new');
  return (
    <View style={{ flex: 1 }}>
      <Bar title="المنتجات" />
      <SearchBox value={text} onChange={setText} placeholder="اسم المنتج" />
      <PagedList query={useProducts(search, show)} id={(p) => p.id} render={(p) => <Row p={p} sample={samples.includes(p.id)} />}
        header={<View style={{ gap: 12 }}><ChipRow><Chip title="الكل" on={show === 'all'} onPress={() => setShow('all')} /><Chip title="المخفي" on={show === 'hidden'} onPress={() => setShow('hidden')} /></ChipRow>{owner && samples.length && !search && show === 'all' ? <Samples n={samples.length} /> : null}</View>}
        empty={search || show === 'hidden' ? <Empty title="مفيش منتجات هنا" /> : <Empty icon={Shirt} title="لسه مفيش منتجات" text="ضيف أول منتج بصورته وسعره ومقاساته." action="ضيف منتج" onAction={add} />} />
      <Pressable accessibilityRole="button" accessibilityLabel="ضيف منتج" onPress={add} style={{ position: 'absolute', bottom: 18, end: 18, width: 60, height: 60, borderRadius: 30, backgroundColor: c.ink, borderWidth: 2, borderColor: c.paper, alignItems: 'center', justifyContent: 'center' }}><Plus size={28} color={c.onButton} /></Pressable>
    </View>
  );
}
