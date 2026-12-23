import { useEffect } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeOutLeft, LinearTransition, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { ShoppingBag, Trash2 } from '@remai/core/src/icons';
import { Bar, Button, Empty, Failed, IconButton, Loading, Page, Photo, Stepper, Txt, c, font, money, satin, useCount } from '@remai/core';
import { useBag } from '../../lib/bag';
import { readBag } from '../../lib/checkout';
import { useProductsById, useSettings } from '../../lib/data';

export default function BagScreen() {
  const { lines, setQty, remove } = useBag();
  const q = useProductsById(lines.map((l) => l.productId), 'bag');
  const settings = useSettings().data;
  if (!lines.length) return <View style={{ flex: 1 }}><Bar title="السلة" /><Page><Empty icon={ShoppingBag} title="السلة مستنياكي" text="القطع اللي تختاريها هتلاقيها هنا." action="اتفرجي على المتجر" onAction={() => router.navigate('/shop')} /></Page></View>;
  const { rows, subtotal, ok } = readBag(lines, q.data ?? []);
  const over = settings?.free_shipping_over ?? 0;
  return (
    <View style={{ flex: 1 }}>
      <Bar title="السلة" />
      {q.isError ? <Failed error={q.error} retry={() => q.refetch()} /> : !q.data ? <Loading /> : (
        <Page footer={<>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><Txt color={c.muted}>إجمالي القطع</Txt><Total n={subtotal} /></View>
          <Button title="كمّلي الطلب" disabled={!ok} style={{ borderRadius: 28 }} onPress={() => router.push('/checkout')} />
          <Txt v="small" style={{ textAlign: 'center' }}>مش هتدفعي حاجة دلوقتي. الدفع لما تستلمي.</Txt>
        </>}>
          {ok && over ? <FreeShipping have={subtotal} need={over} /> : null}
          {!ok ? <Txt color={c.rose}>عدّلي القطع المتعلّم عليها علشان تكمّلي.</Txt> : null}
          {rows.map((r) => (
            <Animated.View key={r.variantId} layout={LinearTransition.springify().damping(18)} exiting={FadeOutLeft.duration(220)} style={{ flexDirection: 'row', padding: 10, gap: 14, backgroundColor: c.paper, borderRadius: 22, boxShadow: '0 8px 24px rgba(110,50,50,0.07)' }}>
              <Pressable accessibilityRole="link" accessibilityLabel={r.product?.name ?? 'قطعة'} disabled={!r.product} onPress={() => router.push(`/product/${r.productId}`)}>
                <Photo path={r.product?.images[0]} small style={{ width: 98, height: 130, borderRadius: 16 }} />
              </Pressable>
              <View style={{ flex: 1, justifyContent: 'space-between', paddingVertical: 4 }}>
                <View>
                  <View style={{ flexDirection: 'row' }}>
                    <Txt v="strong" numberOfLines={2} style={{ flex: 1 }}>{r.product?.name ?? 'قطعة مابقتش متاحة'}</Txt>
                    <View style={{ marginTop: -10, marginLeft: -8 }}><IconButton icon={Trash2} label={`شيلي ${r.product?.name ?? 'القطعة'}`} color={c.muted} size={19} onPress={() => remove(r.variantId)} /></View>
                  </View>
                  <Txt v="small">{[r.variant?.color, r.variant?.size].filter(Boolean).join('، ')}</Txt>
                  {r.problem ? <Txt v="small" color={c.rose} style={{ fontFamily: font.bold }}>{r.problem}</Txt> : null}
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  {r.variant && r.variant.stock > 0 ? <Stepper value={r.qty} max={Math.min(r.variant.stock, 20)} onChange={(n) => setQty(r.variantId, Math.min(n, r.variant!.stock))} /> : <View />}
                  {r.problem ? null : <Txt v="strong">{money(r.product!.price * r.qty)}</Txt>}
                </View>
              </View>
            </Animated.View>
          ))}
        </Page>
      )}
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
    <View style={{ backgroundColor: c.box, borderRadius: 20, padding: 16, gap: 12 }}>
      <Txt color="#FFF" style={{ textAlign: 'center' }}>{part >= 1 ? 'الشحن علينا المرة دي' : <>فاضل <Txt v="strong" color={c.goldLight}>{money(need - have)}</Txt> والشحن يبقى مجاني</>}</Txt>
      <View style={{ height: 8, borderRadius: 4, backgroundColor: '#332A2B', overflow: 'hidden' }}><Animated.View style={[{ height: 8, borderRadius: 4, overflow: 'hidden' }, a]}><LinearGradient colors={satin} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={{ flex: 1 }} /></Animated.View></View>
    </View>
  );
}
