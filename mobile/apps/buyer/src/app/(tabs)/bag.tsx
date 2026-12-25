import { useEffect, useMemo } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeOutLeft, LinearTransition, useAnimatedStyle, useSharedValue, withSpring } from '@remai/core/src/anim';
import { Trash2 } from '@remai/core/src/icons';
import { Bar, Button, Failed, IconButton, Loading, Page, Photo, Stepper, Txt, c, font, money, satin, useCount, type Product, tr, SEP, say } from '@remai/core';
import { Room } from '../../components/room';
import { EmptyScene } from '../../components/empty-scene';
import { useBag } from '../../lib/bag';
import { readBag } from '../../lib/checkout';
import { useCatalog, useCategories, useProductsById, useSettings } from '../../lib/data';
import { openProduct } from '../../lib/morph';
import { completeLook } from '../../lib/world';

export default function BagScreen() {
  const { lines, setQty, remove } = useBag();
  const q = useProductsById(lines.map((l) => l.productId), 'bag');
  const settings = useSettings().data;
  if (!lines.length) return <EmptyScene name={tr('السلة', 'Bag')} title={tr('السلة مستنياكي', 'Your bag is waiting')} text={tr('القطع اللي تختاريها هتلاقيها هنا.', 'The pieces you choose will be here.')} pick={3} />;
  const { rows, subtotal, ok } = readBag(lines, q.data ?? []);
  const over = settings?.free_shipping_over ?? 0;
  return (
    <Room>
      <Bar title={tr('السلة', 'Bag')} />
      {q.isError ? <Failed error={q.error} retry={() => q.refetch()} /> : !q.data ? <Loading /> : (
        <Page footer={<>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><Txt color={c.muted}>{tr('إجمالي القطع', 'Pieces total')}</Txt><Total n={subtotal} /></View>
          <Button title={tr('كمّلي الطلب', 'Check out')} disabled={!ok} style={{ borderRadius: 28 }} onPress={() => router.push('/checkout')} />
          <Txt v="small" style={{ textAlign: 'center' }}>{tr('مش هتدفعي حاجة دلوقتي. الدفع لما تستلمي.', 'Nothing to pay now. You pay when it arrives.')}</Txt>
        </>}>
          {ok && over ? <FreeShipping have={subtotal} need={over} /> : null}
          {!ok ? <Txt color={c.rose}>{tr('عدّلي القطع المتعلّم عليها علشان تكمّلي.', 'Change the marked pieces to continue.')}</Txt> : null}
          {rows.map((r) => (
            <Animated.View key={r.variantId} layout={LinearTransition.springify().damping(18)} exiting={FadeOutLeft.duration(220)} style={{ flexDirection: 'row', paddingBottom: 18, gap: 18, borderBottomWidth: 1, borderColor: c.line }}>
              <Pressable accessibilityRole="link" accessibilityLabel={r.product?.name ?? tr('قطعة', 'Piece')} disabled={!r.product} onPress={() => router.push(`/product/${r.productId}`)}>
                <Photo path={r.product?.images[0]} small style={{ width: 112, height: 150, borderRadius: 4 }} />
              </Pressable>
              <View style={{ flex: 1, justifyContent: 'space-between', paddingVertical: 4 }}>
                <View>
                  <View style={{ flexDirection: 'row' }}>
                    <Txt v="heading" numberOfLines={2} style={{ flex: 1 }}>{r.product?.name ?? tr('قطعة مابقتش متاحة', 'No longer available')}</Txt>
                    <View style={{ marginTop: -10, marginEnd: -8 }}><IconButton icon={Trash2} label={tr(`شيلي ${r.product?.name ?? tr('القطعة', 'the piece')}`, `Remove ${r.product?.name ?? 'the piece'}`)} color={c.muted} size={19} onPress={() => remove(r.variantId)} /></View>
                  </View>
                  <Txt v="small">{[r.variant?.color, r.variant?.size].flatMap((x) => (x ? [say(x)] : [])).join(SEP)}</Txt>
                  {r.problem ? <Txt v="small" color={c.rose} style={{ fontFamily: font.bold }}>{r.problem}</Txt> : null}
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  {r.variant && r.variant.stock > 0 ? <Stepper value={r.qty} max={Math.min(r.variant.stock, 20)} onChange={(n) => setQty(r.variantId, Math.min(n, r.variant!.stock))} /> : <View />}
                  {r.problem ? null : <Txt v="strong">{money(r.product!.price * r.qty)}</Txt>}
                </View>
              </View>
            </Animated.View>
          ))}
          <GoesWith bag={rows.flatMap((r) => (r.product ? [r.product] : []))} />
        </Page>
      )}
    </Room>
  );
}

/** What finishes the look she is about to order, picked by colour and price from the other departments. */
function GoesWith({ bag }: { bag: Product[] }) {
  const catalog = useCatalog().data, shelves = useCategories().data, first = bag[0], ids = bag.map((p) => p.id).join();
  const picks = useMemo(() => (first && catalog && shelves ? completeLook(first, catalog.filter((x) => !ids.split(',').includes(x.id)), shelves, 3) : []), [first, ids, catalog, shelves]);
  if (!picks.length) return null;
  return (
    <View style={{ gap: 12, marginTop: 6 }}>
      <Txt v="heading">{tr('بيكمّل طلّتك', 'Completes your look')}</Txt>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {picks.map((x) => (
          <Pressable key={x.id} accessibilityRole="link" accessibilityLabel={`${x.name}${SEP}${money(x.price)}`} onPress={(e) => openProduct(x.id, e.currentTarget)} style={{ flex: 1, maxWidth: 200, gap: 6 }}>
            <View {...({ dataSet: { photo: '' } } as object)}><Photo path={x.images[0]} small style={{ width: '100%', aspectRatio: 0.75, borderRadius: 4 }} /></View>
            <View><Txt v="small" color={c.ink} numberOfLines={1}>{x.name}</Txt><Txt v="small" color={c.goldInk}>{money(x.price)}</Txt></View>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function Total({ n }: { n: number }) { return <Txt v="number">{money(useCount(n, 450))}</Txt>; }

/** The ribbon runs along the box as the bag fills, and reaches the end at free shipping. */
function FreeShipping({ have, need }: { have: number; need: number }) {
  const part = Math.min(1, have / need);
  const k = useSharedValue(0);
  useEffect(() => { k.value = withSpring(part, { damping: 16, stiffness: 90 }); }, [part, k]);
  const a = useAnimatedStyle(() => ({ width: `${Math.min(100, k.value * 100)}%` }));
  return (
    <View style={{ gap: 10, marginBottom: 8 }}>
      <Txt color={c.accent}>{part >= 1 ? tr('الشحن علينا المرة دي', 'Shipping is on us this time') : <>{tr('فاضل', 'Add')} <Txt v="strong" color={c.accent}>{money(need - have)}</Txt> {tr('والشحن يبقى مجاني', 'more for free shipping')}</>}</Txt>
      <View style={{ height: 3, borderRadius: 2, backgroundColor: c.line, overflow: 'hidden' }}><Animated.View style={[{ height: 3, borderRadius: 2, overflow: 'hidden' }, a]}><LinearGradient colors={satin} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={{ flex: 1 }} /></Animated.View></View>
    </View>
  );
}
