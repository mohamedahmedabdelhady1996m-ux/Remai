import { useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Camera, ImagePlus, Trash2, X } from '@remai/core/src/icons';
import { Bar, Button, Card, Chip, ChipRow, DEPARTMENTS, Failed, Field, IconButton, Loading, PRODUCT_FIELDS, Page, Photo, Sheet, Toggle, Txt, ask, c, call, confirm, money, notify, notifyError, supabase, toNumber, type Category, type Product } from '@remai/core';
import { useAction, useCategories, useIsOwner } from '../../lib/data';
import { dropPhotos, pickPhotos, uploadPhoto } from '../../lib/photos';

export default function ProductScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const owner = useIsOwner();
  const cats = useCategories();
  const isNew = id === 'new';
  // Read fresh each time: the stock on this form must be the stock right now.
  const q = useQuery({ queryKey: ['edit-product', id], enabled: !isNew, gcTime: 0, staleTime: Infinity, refetchOnWindowFocus: false, queryFn: async () => {
    const p = await ask<Product>(supabase.from('store_products').select(PRODUCT_FIELDS).eq('id', id).single());
    const cost = await supabase.from('product_costs').select('cost').eq('product_id', id).maybeSingle();
    if (cost.error) throw cost.error;
    return { p, cost: (cost.data?.cost as number | undefined) ?? null };
  } });
  const ready = cats.data && (isNew || q.data);
  return (
    <View style={{ flex: 1 }}>
      <Bar back title={isNew ? 'منتج جديد' : 'تعديل المنتج'} />
      {ready ? <Form key={id} p={q.data?.p} cost={q.data?.cost ?? null} cats={cats.data} owner={owner} /> : q.isError ? <Failed error={q.error} retry={() => q.refetch()} /> : <Loading />}
    </View>
  );
}

type V = { key: string; size: string; color: string; stock: string; was: number };
const PRESETS: [string, string[]][] = [['S إلى XL', ['S', 'M', 'L', 'XL']], ['36 إلى 41', ['36', '37', '38', '39', '40', '41']], ['عبايات 52 إلى 58', ['52', '54', '56', '58']], ['مقاس واحد', ['']]];
let seq = 0;
const blank = (size = '', color = ''): V => ({ key: `n${seq++}`, size, color, stock: '', was: 0 });

function Form({ p, cost, cats, owner }: { p?: Product; cost: number | null; cats: Category[]; owner: boolean }) {
  const { busy, run } = useAction();
  const [images, setImages] = useState<string[]>(p?.images ?? []);
  const [uploading, setUploading] = useState(0);
  const [f, setF] = useState({ name: p?.name ?? '', description: p?.description ?? '', price: p ? String(p.price) : '', before: p?.compare_at_price ? String(p.compare_at_price) : '', cost: cost === null ? '' : String(cost) });
  const [cat, setCat] = useState<number | undefined>(p?.category_id);
  const [dep, setDep] = useState(cats.find((x) => x.id === p?.category_id)?.department ?? DEPARTMENTS[0].key);
  const [active, setActive] = useState(p?.active ?? true);
  const [featured, setFeatured] = useState(p?.featured ?? false);
  const [vs, setVs] = useState<V[]>(() => (p?.product_variants ?? []).filter((v) => v.active).sort((a, b) => a.sort - b.sort).map((v) => ({ key: v.id, size: v.size, color: v.color, stock: String(v.stock), was: v.stock })));
  const [source, setSource] = useState(false);
  const [tried, setTried] = useState(false);
  const set = (k: keyof typeof f) => (v: string) => setF((x) => ({ ...x, [k]: v }));
  const setV = (key: string, d: Partial<V>) => setVs((l) => l.map((v) => (v.key === key ? { ...v, ...d } : v)));

  const price = toNumber(f.price);
  const before = f.before.trim() ? toNumber(f.before) : null;
  const costN = f.cost.trim() ? toNumber(f.cost) : null;
  const names = vs.map((v) => `${v.size.trim()}|${v.color.trim()}`);
  const bad = {
    name: f.name.trim() ? null : 'اكتب اسم المنتج.',
    price: price ? null : 'اكتب السعر بالأرقام.',
    before: !f.before.trim() || (before !== null && price !== null && before > price) ? null : 'لازم يكون أعلى من السعر الحالي.',
    cost: !f.cost.trim() || costN !== null ? null : 'اكتب التكلفة بالأرقام.',
    cat: cat ? null : 'اختار القسم.',
    vs: !vs.length ? 'ضيف المقاسات والكمية.' : new Set(names).size < names.length ? 'فيه مقاس ولون مكررين.' : vs.some((v) => v.stock.trim() && !Number.isInteger(toNumber(v.stock))) ? 'الكمية لازم تكون رقم صحيح.' : null,
  };
  const e = (k: keyof typeof bad) => (tried ? bad[k] : null);

  const addPhotos = async (from: 'library' | 'camera') => {
    setSource(false);
    try {
      const picked = await pickPhotos(from, 8 - images.length);
      setUploading(picked.length);
      for (const a of picked) { const path = await uploadPhoto(a); setImages((l) => [...l, path]); setUploading((n) => n - 1); }
    } catch (x) {
      setUploading(0);
      if ((x as { message?: string }).message === 'NO_CAMERA') notify('اسمح للتطبيق يستخدم الكاميرا من إعدادات الموبايل.', true); else notifyError(x);
    }
  };
  const save = async () => {
    setTried(true);
    const first = Object.values(bad).find(Boolean);
    if (first) return notify(first, true);
    const ok = await run(() => call('save_product', {
      p_product: { id: p?.id ?? null, category_id: cat, name: f.name, description: f.description, price, compare_at_price: before, images, featured, active },
      p_variants: vs.map((v) => ({ size: v.size, color: v.color, stock: v.stock.trim() ? toNumber(v.stock) : 0, stock_was: v.was })), p_cost: costN,
    }), 'المنتج اتحفظ');
    if (ok) router.back();
  };

  const remove = async () => {
    if (!p || !(await confirm({ title: `تمسح ${p.name}؟`, text: 'هيختفي من المتجر نهائي بصوره ومخزونه. الطلبات القديمة والحسابات مش بتتأثر.', yes: 'امسح المنتج', danger: true }))) return;
    if (await run(async () => dropPhotos(await call<string[]>('delete_product', { p_product: p.id })), 'المنتج اتمسح')) router.back();
  };

  return (
    <Page footer={<Button title="احفظ المنتج" busy={busy} disabled={uploading > 0} onPress={save} />}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {images.map((im, i) => (
          <View key={im}>
            <Pressable accessibilityRole="button" accessibilityLabel={i ? `خلّي صورة ${i + 1} الرئيسية` : 'الصورة الرئيسية'} onPress={() => setImages((l) => [im, ...l.filter((x) => x !== im)])}><Photo path={im} small style={{ width: 96, height: 122, borderRadius: 12, borderWidth: i ? 0 : 3, borderColor: c.gold }} /></Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel={`شيل صورة ${i + 1}`} hitSlop={8} onPress={() => setImages((l) => l.filter((x) => x !== im))} style={{ position: 'absolute', top: 4, end: 4, backgroundColor: c.box, borderRadius: 14, padding: 5 }}><X size={16} color="#FFF" /></Pressable>
          </View>
        ))}
        {images.length + uploading < 8 ? (
          <Pressable accessibilityRole="button" accessibilityLabel="ضيف صور" onPress={() => setSource(true)} style={{ width: 96, height: 122, borderRadius: 12, borderWidth: 1.5, borderStyle: 'dashed', borderColor: c.gold, alignItems: 'center', justifyContent: 'center', gap: 6 }}>
            {uploading ? <ActivityIndicator color={c.gold} /> : <ImagePlus size={26} color={c.goldInk} />}<Txt v="small">{uploading ? 'بيترفع' : 'ضيف صور'}</Txt>
          </Pressable>
        ) : null}
      </View>
      {images.length > 1 ? <Txt v="small">دوس على صورة علشان تبقى الرئيسية.</Txt> : null}
      <Card style={{ gap: 14 }}>
        <Field label="اسم المنتج" value={f.name} onChangeText={set('name')} maxLength={120} error={e('name')} />
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Field label="السعر" value={f.price} onChangeText={set('price')} keyboardType="decimal-pad" error={e('price')} style={{ flex: 1 }} />
          <Field label="قبل الخصم (اختياري)" value={f.before} onChangeText={set('before')} keyboardType="decimal-pad" error={e('before')} style={{ flex: 1 }} />
        </View>
        {owner ? <Field label="التكلفة عليك" value={f.cost} onChangeText={set('cost')} keyboardType="decimal-pad" error={e('cost')}
          hint={price && costN !== null ? `ربح القطعة ${money(price - costN)}. العملاء والموظفين مش بيشوفوا التكلفة.` : 'علشان الربح يتحسب صح. العملاء والموظفين مش بيشوفوها.'} /> : null}
        <Field label="الوصف (اختياري)" value={f.description} onChangeText={set('description')} multiline maxLength={2000} />
      </Card>
      <View style={{ gap: 10, marginHorizontal: -16 }}>
        <Txt v="heading" style={{ paddingHorizontal: 16 }}>القسم</Txt>
        <ChipRow>{DEPARTMENTS.map((d) => <Chip key={d.key} title={d.name} on={d.key === dep} onPress={() => { setDep(d.key); setCat(undefined); }} />)}</ChipRow>
        <ChipRow>{cats.filter((x) => x.department === dep && (x.active || x.id === cat)).map((x) => <Chip key={x.id} title={x.name} on={x.id === cat} onPress={() => setCat(x.id)} />)}</ChipRow>
        {e('cat') ? <Txt v="small" color={c.rose} style={{ paddingHorizontal: 16 }}>{bad.cat}</Txt> : null}
      </View>
      <Card>
        <Txt v="heading">المقاسات والكمية</Txt>
        {!vs.length ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{PRESETS.map(([n, l]) => <Chip key={n} title={n} onPress={() => setVs(l.map((x) => blank(x)))} />)}</View> : null}
        {vs.map((v, i) => (
          <View key={v.key} style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end' }}>
            <Field label={i ? '' : 'المقاس'} accessibilityLabel={`المقاس، سطر ${i + 1}`} value={v.size} onChangeText={(t) => setV(v.key, { size: t, was: 0 })} editable={!p || v.key.startsWith('n')} style={{ flex: 1 }} />
            <Field label={i ? '' : 'اللون'} accessibilityLabel={`اللون، سطر ${i + 1}`} value={v.color} onChangeText={(t) => setV(v.key, { color: t, was: 0 })} editable={!p || v.key.startsWith('n')} style={{ flex: 1.3 }} />
            <Field label={i ? '' : 'الكمية'} accessibilityLabel={`الكمية، سطر ${i + 1}`} value={v.stock} onChangeText={(t) => setV(v.key, { stock: t })} keyboardType="number-pad" placeholder="0" style={{ flex: 1 }} />
            <IconButton icon={Trash2} label={`شيل سطر ${i + 1}`} size={19} color={c.muted} onPress={() => setVs((l) => l.filter((x) => x.key !== v.key))} />
          </View>
        ))}
        {vs.length ? <Button kind="plain" title="ضيف مقاس أو لون" onPress={() => setVs((l) => [...l, blank('', l.at(-1)?.color)])} /> : null}
        {e('vs') ? <Txt v="small" color={c.rose}>{bad.vs}</Txt> : null}
      </Card>
      <Card>
        <Toggle label="ظاهر في المتجر" hint="اقفله لو عايز توقف بيعه من غير ما تمسحه." value={active} onChange={setActive} />
        <Toggle label="في اختيارات ريماي" hint="بيظهر في أول الصفحة الرئيسية." value={featured} onChange={setFeatured} />
      </Card>
      {p && owner ? <Button kind="danger" icon={Trash2} title="امسح المنتج" disabled={busy} onPress={remove} /> : null}
      <Sheet open={source} onClose={() => setSource(false)} title="ضيف صور">
        <Button icon={ImagePlus} title="من الصور" onPress={() => addPhotos('library')} />
        <Button kind="outline" icon={Camera} title="صوّر دلوقتي" onPress={() => addPhotos('camera')} />
      </Sheet>
    </Page>
  );
}
