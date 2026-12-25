import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Plus, Shirt } from '@remai/core/src/icons';
import { Bar, Button, Card, Chip, ChipRow, Empty, Photo, Tag, Txt, c, call, confirm, money, type Product, tr } from '@remai/core';
import { PagedList, SearchBox } from '../../components/list';
import { useAction, useIsOwner, useProducts, useSamples } from '../../lib/data';
import { dropPhotos } from '../../lib/photos';

function Row({ p, sample }: { p: Product; sample: boolean }) {
  const n = p.product_variants.reduce((s, v) => s + (v.active ? v.stock : 0), 0);
  return (
    <Pressable accessibilityRole="link" onPress={() => router.push(`/product/${p.id}`)} style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}>
      <Card style={{ flexDirection: 'row', padding: 10, gap: 12, alignItems: 'center' }}>
        <Photo path={p.images[0]} small style={{ width: 60, height: 76, borderRadius: 8 }} />
        <View style={{ flex: 1 }}><Txt v="strong" numberOfLines={1}>{p.name}</Txt><Txt>{money(p.price)}</Txt><Txt v="small" color={n ? c.muted : c.rose}>{n ? tr(`${n} قطعة في المخزون`, `${n} in stock`) : tr('خلص من المخزون', 'Out of stock')}</Txt></View>
        {!p.active ? <Tag title={tr('مخفي', 'Hidden')} tone="plain" /> : sample ? <Tag title={tr('تجريبي', 'Sample')} tone="plain" /> : p.featured ? <Tag title={tr('مختار', 'Featured')} /> : null}
      </Card>
    </Pressable>
  );
}
/** Sample products are there to show the store at work. They have no real stock, so they go before it opens. */
function Samples({ n }: { n: number }) {
  const { busy, run } = useAction();
  const clear = async () => {
    if (await confirm({ title: tr('تمسح كل المنتجات التجريبية؟', 'Delete all sample products?'), text: tr(`هيتمسح ${n} منتج تجريبي نهائي. المنتجات اللي ضفتها أو عدّلتها انت مش هتتمسح.`, `${n} sample products will be deleted for good. Products you added or edited stay.`), yes: tr('امسحهم كلهم', 'Delete them all'), danger: true }))
      await run(async () => dropPhotos(await call<string[]>('delete_sample_products')), tr('المنتجات التجريبية اتمسحت', 'Sample products deleted'));
  };
  return (
    <Card style={{ marginHorizontal: 16 }}>
      <Txt v="heading">{tr(`عندك ${n} منتج تجريبي`, `You have ${n} sample products`)}</Txt>
      <Txt color={c.muted}>{tr('علشان تشوف المتجر شغال. مالهمش مخزون حقيقي، فامسحهم قبل ما تفتح للعملاء. لو عدّلت واحد وحفظته، بيبقى منتجك.', 'They show the store at work. They have no real stock, so delete them before you open. If you edit one and save it, it becomes yours.')}</Txt>
      <Button kind="danger" title={tr('امسحهم كلهم', 'Delete them all')} busy={busy} onPress={clear} />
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
      <Bar title={tr('المنتجات', 'Products')} />
      <SearchBox value={text} onChange={setText} placeholder={tr('اسم المنتج', 'Product name')} />
      <PagedList query={useProducts(search, show)} id={(p) => p.id} render={(p) => <Row p={p} sample={samples.includes(p.id)} />}
        header={<View style={{ gap: 12 }}><ChipRow><Chip title={tr('الكل', 'All')} on={show === 'all'} onPress={() => setShow('all')} /><Chip title={tr('المخفي', 'Hidden')} on={show === 'hidden'} onPress={() => setShow('hidden')} /></ChipRow>{owner && samples.length && !search && show === 'all' ? <Samples n={samples.length} /> : null}</View>}
        empty={search || show === 'hidden' ? <Empty title={tr('مفيش منتجات هنا', 'No products here')} /> : <Empty icon={Shirt} title={tr('لسه مفيش منتجات', 'No products yet')} text={tr('ضيف أول منتج بصورته وسعره ومقاساته.', 'Add the first one with its photo, price and sizes.')} action={tr('ضيف منتج', 'Add a product')} onAction={add} />} />
      <Pressable accessibilityRole="button" accessibilityLabel={tr('ضيف منتج', 'Add a product')} onPress={add} style={{ position: 'absolute', bottom: 18, end: 18, width: 60, height: 60, borderRadius: 30, backgroundColor: c.ink, borderWidth: 2, borderColor: c.paper, alignItems: 'center', justifyContent: 'center' }}><Plus size={28} color={c.onButton} /></Pressable>
    </View>
  );
}
