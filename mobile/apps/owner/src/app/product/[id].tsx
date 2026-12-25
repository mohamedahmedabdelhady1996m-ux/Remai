import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Camera, ImagePlus, Trash2, X } from '@remai/core/src/icons';
import { Bar, Button, Card, Chip, ChipRow, DEPARTMENTS, Failed, Field, IconButton, Loading, PRODUCT_FIELDS, Page, Photo, Sheet, Toggle, Txt, ask, c, call, confirm, money, notify, notifyError, supabase, toNumber, type Category, type Product, tr, say, english, withEnglish } from '@remai/core';
import { useAction, useCategories, useIsOwner } from '../../lib/data';
import { dropPhotos, pickPhotos, uploadPhoto } from '../../lib/photos';
import { kit, useKit } from '../../lib/kit';
import { canStage, cutOut, warmStudio } from '../../lib/studio';
import { writeEnglish } from '../../lib/english';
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
      <Bar back title={isNew ? tr('منتج جديد', 'New product') : tr('تعديل المنتج', 'Edit product')} />
      {ready ? <Form key={id} p={q.data?.p} cost={q.data?.cost ?? null} cats={cats.data} owner={owner} /> : q.isError ? <Failed error={q.error} retry={() => q.refetch()} /> : <Loading />}
    </View>
  );
}

type V = { key: string; size: string; color: string; stock: string; was: number };
const PRESETS: [string, string[]][] = [[tr('S إلى XL', 'S to XL'), ['S', 'M', 'L', 'XL']], [tr('36 إلى 41', '36 to 41'), ['36', '37', '38', '39', '40', '41']], [tr('عبايات 52 إلى 58', 'Abayas 52 to 58'), ['52', '54', '56', '58']], [tr('مقاس واحد', 'One size'), ['']]];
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
  const said = english(p?.description ?? '');
  const [f, setF] = useState({ name: p?.name ?? '', description: said.ar, nameEn: said.name, textEn: said.en, price: p ? String(p.price) : '', before: p?.compare_at_price ? String(p.compare_at_price) : '', cost: cost === null ? '' : String(cost) });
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
    name: f.name.trim() ? null : tr('اكتب اسم المنتج.', 'Enter the product name.'),
    price: price ? null : tr('اكتب السعر بالأرقام.', 'Enter the price in numbers.'),
    before: !f.before.trim() || (before !== null && price !== null && before > price) ? null : tr('لازم يكون أعلى من السعر الحالي.', 'Must be higher than the current price.'),
    cost: !f.cost.trim() || costN !== null ? null : tr('اكتب التكلفة بالأرقام.', 'Enter the cost in numbers.'),
    cat: cat ? null : tr('اختار القسم.', 'Choose a category.'),
    vs: !vs.length ? tr('ضيف المقاسات والكمية.', 'Add sizes and stock.') : new Set(names).size < names.length ? tr('فيه مقاس ولون مكررين.', 'A size and colour are repeated.') : vs.some((v) => v.stock.trim() && !Number.isInteger(toNumber(v.stock))) ? tr('الكمية لازم تكون رقم صحيح.', 'Stock must be a whole number.') : null,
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
      if ((x as { message?: string }).message === 'NO_CAMERA') notify(tr('اسمح للتطبيق يستخدم الكاميرا من إعدادات الموبايل.', 'Allow the app to use the camera in your phone’s settings.'), true); else notifyError(x);
    }
  };
  const save = async () => {
    setTried(true);
    const first = Object.values(bad).find(Boolean);
    if (first) return notify(first, true);
    const paths: string[] = [];
    setSending(true);
    // English is written by itself where the owner left it empty, and again when the Arabic changed under words nobody touched.
    const moved = f.name.trim() !== (p?.name ?? '') || f.description.trim() !== said.ar;
    const own = { name: f.nameEn.trim() && !(moved && f.nameEn === said.name), text: f.textEn.trim() && !(moved && f.textEn === said.en) };
    const writing = !own.name || (!own.text && f.description.trim()) ? writeEnglish(f.name, f.description) : undefined;
    try {
      for (const x of images) {
        if (typeof x === 'string') { paths.push(x); continue; }
        const path = await uploadPhoto(x.plain || !x.view ? x : { uri: x.view, width: 1200 });
        paths.push(path); setImages((l) => l.map((y) => (y === x ? path : y)));
      }
    } catch (x) { setSending(false); return notifyError(x); }
    const wrote = await writing;
    setSending(false);
    const ok = await run(() => call('save_product', {
      p_product: { id: p?.id ?? null, category_id: cat, name: f.name, description: withEnglish(f.description, own.name ? f.nameEn : wrote?.name ?? '', own.text ? f.textEn : wrote?.text ?? ''), price, compare_at_price: before, images: paths, featured, active },
      p_variants: vs.map((v) => ({ size: v.size, color: v.color, stock: v.stock.trim() ? toNumber(v.stock) : 0, stock_was: v.was })), p_cost: costN,
    }), tr('المنتج اتحفظ', 'Product saved'));
    if (ok) leave();
  };

  const remove = async () => {
    if (!p || !(await confirm({ title: tr(`تمسح ${p.name}؟`, `Delete ${p.name}?`), text: tr('هيختفي من المتجر نهائي بصوره ومخزونه. الطلبات القديمة والحسابات مش بتتأثر.', 'It leaves the store for good with its photos and stock. Past orders and accounts are not affected.'), yes: tr('امسح المنتج', 'Delete the product'), danger: true }))) return;
    if (await run(async () => dropPhotos(await call<string[]>('delete_product', { p_product: p.id })), tr('المنتج اتمسح', 'Product deleted'))) leave();
  };

  return (
    <Page footer={<Button title={shots.some((x) => x.busy) ? tr('بنجهّز خلفية الصور', 'Preparing the photos') : tr('احفظ المنتج', 'Save the product')} busy={busy || sending} disabled={shots.some((x) => x.busy)} onPress={save} />}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {images.map((im, i) => { const shot = typeof im === 'string' ? undefined : im, box = { width: 96, height: 128, borderRadius: 12, borderWidth: i ? 0 : 3, borderColor: c.gold }; return (
          <View key={shot?.key ?? (im as string)}>
            <Pressable accessibilityRole="button" accessibilityLabel={shot ? tr(`خلفية صورة ${i + 1}`, `Background of photo ${i + 1}`) : i ? tr(`خلّي صورة ${i + 1} الرئيسية`, `Make photo ${i + 1} the main one`) : tr('الصورة الرئيسية', 'Main photo')} onPress={() => (shot ? setOpen(shot.key) : setImages((l) => [im, ...l.filter((x) => x !== im)]))}>
              {shot ? <Image source={{ uri: seen(shot) }} resizeMode="cover" style={box} /> : <Photo path={im as string} small style={box} />}
              {shot?.busy ? <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: 12, backgroundColor: 'rgba(255,250,248,.78)', alignItems: 'center', justifyContent: 'center', gap: 6 }}><ActivityIndicator color={c.accent} /><Txt v="small" color={c.ink}>{tr('بنجهّزها', 'Preparing')}</Txt></View> : null}
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel={tr(`شيل صورة ${i + 1}`, `Remove photo ${i + 1}`)} hitSlop={8} onPress={() => setImages((l) => l.filter((x) => (typeof x === 'string' ? x !== im : x.key !== shot?.key)))} style={{ position: 'absolute', top: 4, end: 4, backgroundColor: c.paper, borderRadius: 14, padding: 5 }}><X size={16} color={c.ink} /></Pressable>
          </View>
        ); })}
        {images.length < 8 ? (
          <Pressable accessibilityRole="button" accessibilityLabel={tr('ضيف صور', 'Add photos')} onPress={() => setSource(true)} style={{ width: 96, height: 128, borderRadius: 12, borderWidth: 1.5, borderStyle: 'dashed', borderColor: c.gold, alignItems: 'center', justifyContent: 'center', gap: 6 }}>
            <ImagePlus size={26} color={c.goldInk} /><Txt v="small">{tr('ضيف صور', 'Add photos')}</Txt>
          </Pressable>
        ) : null}
      </View>
      {coming && shots.length ? <Card style={{ gap: 10 }}>
        <Txt v="strong">{tr('بننزّل أداة الخلفيات لأول مرة', 'Downloading the background tool')}: {Math.floor(tool.part * 100)}%</Txt>
        <View style={{ height: 6, borderRadius: 3, backgroundColor: c.line, overflow: 'hidden' }}><View style={{ height: 6, borderRadius: 3, width: `${Math.round(tool.part * 100)}%`, backgroundColor: c.accent }} /></View>
        <Txt v="small">{tr('بتنزل مرة واحدة بس (43 ميجا). سيب الأبلكيشن مفتوح، ولما تخلص القطعة هتقف لوحدها في أوضة المتجر. لو مستعجل، احفظ دلوقتي والصورة هتفضل على خلفية المتجر البسيطة.', 'This downloads once (43 MB). Keep the app open, and when it is done the piece stands by itself in the store’s room. In a hurry? Save now and the photo keeps the store’s simple background.')}</Txt>
      </Card> : null}
      {shots.length ? <Txt v="small">{tr('الخلفية بتتعمل لوحدها. دوس على الصورة لو عايز تغيّر لونها أو ترجّع الأصلية.', 'The background is made for you. Tap the photo to change its colour or go back to the original.')}</Txt> : images.length > 1 ? <Txt v="small">{tr('دوس على صورة علشان تبقى الرئيسية.', 'Tap a photo to make it the main one.')}</Txt> : null}
      <Card style={{ gap: 14 }}>
        <Field label={tr('اسم المنتج', 'Product name')} value={f.name} onChangeText={set('name')} maxLength={120} error={e('name')} />
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Field label={tr('السعر', 'Price')} value={f.price} onChangeText={set('price')} keyboardType="decimal-pad" error={e('price')} style={{ flex: 1 }} />
          <Field label={tr('قبل الخصم (اختياري)', 'Before discount (optional)')} value={f.before} onChangeText={set('before')} keyboardType="decimal-pad" error={e('before')} style={{ flex: 1 }} />
        </View>
        {owner ? <Field label={tr('التكلفة عليك', 'What it costs you')} value={f.cost} onChangeText={set('cost')} keyboardType="decimal-pad" error={e('cost')}
          hint={price && costN !== null ? tr(`ربح القطعة ${money(price - costN)}. العملاء والموظفين مش بيشوفوا التكلفة.`, `You make ${money(price - costN)} on each. Customers and staff do not see the cost.`) : tr('علشان الربح يتحسب صح. العملاء والموظفين مش بيشوفوها.', 'So profit comes out right. Customers and staff do not see it.')} /> : null}
        <Field label={tr('الوصف (اختياري)', 'Description (optional)')} value={f.description} onChangeText={set('description')} multiline maxLength={1100} />
      </Card>
      <Card style={{ gap: 14 }}>
        <Txt v="heading">{tr('للي بتتسوّق بالإنجليزي', 'For customers shopping in English')}</Txt>
        <Txt v="small">{tr('لو سبتهم فاضيين، التطبيق بيترجم اللي يقدر عليه لوحده، والباقي بيظهر لها بالعربي.', 'Left empty, the app translates what it can by itself. The rest shows in Arabic.')}</Txt>
        <Field label={tr('الاسم بالإنجليزي (اختياري)', 'Name in English (optional)')} value={f.nameEn} onChangeText={set('nameEn')} maxLength={120} />
        <Field label={tr('الوصف بالإنجليزي (اختياري)', 'Description in English (optional)')} value={f.textEn} onChangeText={set('textEn')} multiline maxLength={750} />
      </Card>
      <View style={{ gap: 10, marginHorizontal: -16 }}>
        <Txt v="heading" style={{ paddingHorizontal: 16 }}>{tr('القسم', 'Category')}</Txt>
        <ChipRow>{DEPARTMENTS.map((d) => <Chip key={d.key} title={d.name} on={d.key === dep} onPress={() => { setDep(d.key); setCat(undefined); }} />)}</ChipRow>
        <ChipRow>{cats.filter((x) => x.department === dep && (x.active || x.id === cat)).map((x) => <Chip key={x.id} title={say(x.name)} on={x.id === cat} onPress={() => setCat(x.id)} />)}</ChipRow>
        {e('cat') ? <Txt v="small" color={c.rose} style={{ paddingHorizontal: 16 }}>{bad.cat}</Txt> : null}
      </View>
      <Card>
        <Txt v="heading">{tr('المقاسات والكمية', 'Sizes and stock')}</Txt>
        {!vs.length ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{PRESETS.map(([n, l]) => <Chip key={n} title={n} onPress={() => setVs(l.map((x) => blank(x)))} />)}</View> : null}
        {vs.map((v, i) => (
          <View key={v.key} style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end' }}>
            <Field label={i ? '' : tr('المقاس', 'Size')} accessibilityLabel={tr(`المقاس، سطر ${i + 1}`, `Size, row ${i + 1}`)} value={v.size} onChangeText={(t) => setV(v.key, { size: t, was: 0 })} editable={!p || v.key.startsWith('n')} style={{ flex: 1 }} />
            <Field label={i ? '' : tr('اللون', 'Colour')} accessibilityLabel={tr(`اللون، سطر ${i + 1}`, `Colour, row ${i + 1}`)} value={v.color} onChangeText={(t) => setV(v.key, { color: t, was: 0 })} editable={!p || v.key.startsWith('n')} style={{ flex: 1.3 }} />
            <Field label={i ? '' : tr('الكمية', 'Stock')} accessibilityLabel={tr(`الكمية، سطر ${i + 1}`, `Stock, row ${i + 1}`)} value={v.stock} onChangeText={(t) => setV(v.key, { stock: t })} keyboardType="number-pad" placeholder="0" style={{ flex: 1 }} />
            <IconButton icon={Trash2} label={tr(`شيل سطر ${i + 1}`, `Remove row ${i + 1}`)} size={19} color={c.muted} onPress={() => setVs((l) => l.filter((x) => x.key !== v.key))} />
          </View>
        ))}
        {vs.length ? <Button kind="plain" title={tr('ضيف مقاس أو لون', 'Add a size or colour')} onPress={() => setVs((l) => [...l, blank('', l.at(-1)?.color)])} /> : null}
        {e('vs') ? <Txt v="small" color={c.rose}>{bad.vs}</Txt> : null}
      </Card>
      <Card>
        <Toggle label={tr('ظاهر في المتجر', 'Shown in the store')} hint={tr('اقفله لو عايز توقف بيعه من غير ما تمسحه.', 'Turn off to stop selling it without deleting it.')} value={active} onChange={setActive} />
        <Toggle label={tr('في اختيارات ريماي', 'In Remai’s picks')} hint={tr('بيظهر في أول الصفحة الرئيسية.', 'Shows at the top of the home page.')} value={featured} onChange={setFeatured} />
      </Card>
      {p && owner ? <Button kind="danger" icon={Trash2} title={tr('امسح المنتج', 'Delete the product')} disabled={busy} onPress={remove} /> : null}
      <ShotSheet shot={shots.find((x) => x.key === open)} first={typeof images[0] !== 'string' && images[0]?.key === open} onClose={() => setOpen(undefined)} onChange={(d) => open && patch(open, d)}
        onFirst={() => setImages((l) => { const x = l.find((y) => typeof y !== 'string' && y.key === open); return x ? [x, ...l.filter((y) => y !== x)] : l; })} />
      <Sheet open={source} onClose={() => setSource(false)} title={tr('ضيف صور', 'Add photos')}>
        <Button icon={ImagePlus} title={tr('من الصور', 'From your photos')} onPress={() => addPhotos('library')} />
        <Button kind="outline" icon={Camera} title={tr('صوّر دلوقتي', 'Take a photo now')} onPress={() => addPhotos('camera')} />
      </Sheet>
    </Page>
  );
}
