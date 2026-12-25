import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Camera, ImagePlus, Trash2, X } from '@remai/core/src/icons';
import { Bar, Button, Card, Chip, ChipRow, DEPARTMENTS, Failed, Field, IconButton, Loading, PRODUCT_FIELDS, Page, Photo, Sheet, Toggle, Txt, ask, c, call, confirm, money, notify, notifyError, supabase, toNumber, type Category, type Product } from '@remai/core';
import { useAction, useCategories, useIsOwner } from '../../lib/data';
import { dropPhotos, pickPhotos, uploadPhoto } from '../../lib/photos';
import { kit, useKit } from '../../lib/kit';
import { canStage, cutOut, warmStudio } from '../../lib/studio';
import { ShotSheet, paint, paintHung, seen, type Shot } from '../../components/shot';

const leave = () => (router.canGoBack() ? router.back() : router.replace('/products'));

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
  const [images, setImages] = useState<(string | Shot)[]>(p?.images ?? []);
  const [open, setOpen] = useState<string>();
  const [sending, setSending] = useState(false);
  const shots = images.filter((x): x is Shot => typeof x !== 'string');
  const patch = (key: string, d: Partial<Shot>) => setImages((l) => l.map((x) => (typeof x !== 'string' && x.key === key ? { ...x, ...d } : x)));
  useEffect(() => { if (canStage && !p) warmStudio(); }, [p]);
  const [f, setF] = useState({ name: p?.name ?? '', description: p?.description ?? '', price: p ? String(p.price) : '', before: p?.compare_at_price ? String(p.compare_at_price) : '', cost: cost === null ? '' : String(cost) });
  const [cat, setCat] = useState<number | undefined>(p?.category_id);
  const [dep, setDep] = useState(cats.find((x) => x.id === p?.category_id)?.department ?? DEPARTMENTS[0].key);
  const [active, setActive] = useState(p?.active ?? true);
  const [featured, setFeatured] = useState(p?.featured ?? false);
  const [vs, setVs] = useState<V[]>(() => (p?.product_variants ?? []).filter((v) => v.active).sort((a, b) => a.sort - b.sort).map((v) => ({ key: v.id, size: v.size, color: v.color, stock: String(v.stock), was: v.stock })));
  const tool = useKit();
  const coming = canStage && tool.on === 'loading' && tool.part > 0 && tool.part < 1;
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
      const added: Shot[] = (await pickPhotos(from, 8 - images.length)).map((a) => ({ key: `s${seq++}`, uri: a.uri, width: a.width, busy: true, plain: true, tone: 0, stand: 'obj' }));
      setImages((l) => [...l, ...added]);
      // The first time, the finder is still on its way: the photos hang on the store's wall meanwhile, and can be saved like that.
      const here = !canStage || await Promise.race([kit().then(() => true, () => true), new Promise<boolean>((ok) => setTimeout(() => ok(false), 1500))]);
      if (!here) for (const { key, uri } of added) patch(key, { view: await paintHung(uri), plain: false, busy: false });
      for (const { key, uri } of added) { // one after the other: each takes a few seconds of the phone's full attention
        try {
          if (!canStage) { patch(key, { view: await paintHung(uri), plain: false, busy: false }); continue; }
          const cut = await cutOut(uri, cat || dep !== DEPARTMENTS[0].key ? dep === 'clothing' : null);
          const view = cut.sure ? await paint(cut) : await paintHung(uri, cut.tone);
          setImages((l) => l.map((x) => (typeof x !== 'string' && x.key === key ? { ...x, cut, tone: cut.tone, stand: cut.stand, busy: false, view, plain: !!x.view && x.plain } : x))); // the original, if it was asked for meanwhile, stays
        } catch { // nothing was found in it, or the phone was short of memory
          try { if (here) patch(key, { view: await paintHung(uri), plain: false, busy: false }); } catch { patch(key, { busy: false }); }
        }
      }
    } catch (x) {
      if ((x as { message?: string }).message === 'NO_CAMERA') notify('اسمح للتطبيق يستخدم الكاميرا من إعدادات الموبايل.', true); else notifyError(x);
    }
  };
  const save = async () => {
    setTried(true);
    const first = Object.values(bad).find(Boolean);
    if (first) return notify(first, true);
    const paths: string[] = [];
    setSending(true);
    try {
      for (const x of images) {
        if (typeof x === 'string') { paths.push(x); continue; }
        const path = await uploadPhoto(x.plain || !x.view ? x : { uri: x.view, width: 1200 });
        paths.push(path); setImages((l) => l.map((y) => (y === x ? path : y)));
      }
    } catch (x) { setSending(false); return notifyError(x); }
    setSending(false);
    const ok = await run(() => call('save_product', {
      p_product: { id: p?.id ?? null, category_id: cat, name: f.name, description: f.description, price, compare_at_price: before, images: paths, featured, active },
      p_variants: vs.map((v) => ({ size: v.size, color: v.color, stock: v.stock.trim() ? toNumber(v.stock) : 0, stock_was: v.was })), p_cost: costN,
    }), 'المنتج اتحفظ');
    if (ok) leave();
  };

  const remove = async () => {
    if (!p || !(await confirm({ title: `تمسح ${p.name}؟`, text: 'هيختفي من المتجر نهائي بصوره ومخزونه. الطلبات القديمة والحسابات مش بتتأثر.', yes: 'امسح المنتج', danger: true }))) return;
    if (await run(async () => dropPhotos(await call<string[]>('delete_product', { p_product: p.id })), 'المنتج اتمسح')) leave();
  };

  return (
    <Page footer={<Button title={shots.some((x) => x.busy) ? 'بنجهّز خلفية الصور' : 'احفظ المنتج'} busy={busy || sending} disabled={shots.some((x) => x.busy)} onPress={save} />}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {images.map((im, i) => { const shot = typeof im === 'string' ? undefined : im, box = { width: 96, height: 128, borderRadius: 12, borderWidth: i ? 0 : 3, borderColor: c.gold }; return (
          <View key={shot?.key ?? (im as string)}>
            <Pressable accessibilityRole="button" accessibilityLabel={shot ? `خلفية صورة ${i + 1}` : i ? `خلّي صورة ${i + 1} الرئيسية` : 'الصورة الرئيسية'} onPress={() => (shot ? setOpen(shot.key) : setImages((l) => [im, ...l.filter((x) => x !== im)]))}>
              {shot ? <Image source={{ uri: seen(shot) }} resizeMode="cover" style={box} /> : <Photo path={im as string} small style={box} />}
              {shot?.busy ? <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: 12, backgroundColor: 'rgba(255,250,248,.78)', alignItems: 'center', justifyContent: 'center', gap: 6 }}><ActivityIndicator color={c.accent} /><Txt v="small" color={c.ink}>بنجهّزها</Txt></View> : null}
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel={`شيل صورة ${i + 1}`} hitSlop={8} onPress={() => setImages((l) => l.filter((x) => (typeof x === 'string' ? x !== im : x.key !== shot?.key)))} style={{ position: 'absolute', top: 4, end: 4, backgroundColor: c.paper, borderRadius: 14, padding: 5 }}><X size={16} color={c.ink} /></Pressable>
          </View>
        ); })}
        {images.length < 8 ? (
          <Pressable accessibilityRole="button" accessibilityLabel="ضيف صور" onPress={() => setSource(true)} style={{ width: 96, height: 128, borderRadius: 12, borderWidth: 1.5, borderStyle: 'dashed', borderColor: c.gold, alignItems: 'center', justifyContent: 'center', gap: 6 }}>
            <ImagePlus size={26} color={c.goldInk} /><Txt v="small">ضيف صور</Txt>
          </Pressable>
        ) : null}
      </View>
      {coming && shots.length ? <Card style={{ gap: 10 }}>
        <Txt v="strong">بننزّل أداة الخلفيات لأول مرة: {Math.floor(tool.part * 100)}%</Txt>
        <View style={{ height: 6, borderRadius: 3, backgroundColor: c.line, overflow: 'hidden' }}><View style={{ height: 6, borderRadius: 3, width: `${Math.round(tool.part * 100)}%`, backgroundColor: c.accent }} /></View>
        <Txt v="small">بتنزل مرة واحدة بس (43 ميجا). سيب الأبلكيشن مفتوح، ولما تخلص القطعة هتقف لوحدها في أوضة المتجر. لو مستعجل، احفظ دلوقتي والصورة هتفضل على خلفية المتجر البسيطة.</Txt>
      </Card> : null}
      {shots.length ? <Txt v="small">الخلفية بتتعمل لوحدها. دوس على الصورة لو عايز تغيّر لونها أو ترجّع الأصلية.</Txt> : images.length > 1 ? <Txt v="small">دوس على صورة علشان تبقى الرئيسية.</Txt> : null}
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
      <ShotSheet shot={shots.find((x) => x.key === open)} first={typeof images[0] !== 'string' && images[0]?.key === open} onClose={() => setOpen(undefined)} onChange={(d) => open && patch(open, d)}
        onFirst={() => setImages((l) => { const x = l.find((y) => typeof y !== 'string' && y.key === open); return x ? [x, ...l.filter((y) => y !== x)] : l; })} />
      <Sheet open={source} onClose={() => setSource(false)} title="ضيف صور">
        <Button icon={ImagePlus} title="من الصور" onPress={() => addPhotos('library')} />
        <Button kind="outline" icon={Camera} title="صوّر دلوقتي" onPress={() => addPhotos('camera')} />
      </Sheet>
    </Page>
  );
}
