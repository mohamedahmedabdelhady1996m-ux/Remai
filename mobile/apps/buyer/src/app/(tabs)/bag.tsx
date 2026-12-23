import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { ShoppingBag, Trash2 } from '@remai/core/src/icons';
import { Bar, Button, Card, Empty, Failed, IconButton, Line, Loading, Page, Photo, Stepper, Txt, c, money } from '@remai/core';
import { useBag } from '../../lib/bag';
import { readBag } from '../../lib/checkout';
import { useProductsById, useSettings } from '../../lib/data';

export default function BagScreen() {
  const { lines, setQty, remove } = useBag();
  const q = useProductsById(lines.map((l) => l.productId), 'bag');
  const settings = useSettings().data;
  if (!lines.length) return <><Bar title="السلة" /><Page><Empty icon={ShoppingBag} title="السلة فاضية" text="القطع اللي تختاريها هتلاقيها هنا." action="اتفرجي على المتجر" onAction={() => router.navigate('/shop')} /></Page></>;
  const { rows, subtotal, ok } = readBag(lines, q.data ?? []);
  const left = settings?.free_shipping_over ? settings.free_shipping_over - subtotal : 0;
  return (
    <View style={{ flex: 1 }}>
      <Bar title="السلة" />
      {q.isError ? <Failed error={q.error} retry={() => q.refetch()} /> : !q.data ? <Loading /> : (
        <Page footer={<>
          <Line strong label="إجمالي القطع" value={money(subtotal)} />
          <Button title="كمّلي الطلب" disabled={!ok} onPress={() => router.push('/checkout')} />
        </>}>
          {ok && left > 0 ? <Txt style={{ textAlign: 'center' }}>فاضل {money(left)} والشحن يبقى مجاني</Txt> : null}
          {!ok ? <Txt color={c.rose}>عدّلي القطع المتعلّم عليها علشان تكمّلي.</Txt> : null}
          {rows.map((r) => (
            <Card key={r.variantId} style={{ flexDirection: 'row', padding: 10, gap: 12 }}>
              <Pressable accessibilityRole="link" accessibilityLabel={r.product?.name ?? 'قطعة'} disabled={!r.product} onPress={() => router.push(`/product/${r.productId}`)}>
                <Photo path={r.product?.images[0]} small style={{ width: 84, height: 108, borderRadius: 10 }} />
              </Pressable>
              <View style={{ flex: 1, justifyContent: 'space-between' }}>
                <View>
                  <Txt v="strong" numberOfLines={1}>{r.product?.name ?? 'قطعة مابقتش متاحة'}</Txt>
                  <Txt v="small">{[r.variant?.color, r.variant?.size].filter(Boolean).join('، ')}</Txt>
                  {r.problem ? <Txt v="small" color={c.rose}>{r.problem}</Txt> : <Txt>{money(r.product!.price)}</Txt>}
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  {r.variant && r.variant.stock > 0 ? <Stepper value={r.qty} max={Math.min(r.variant.stock, 20)} onChange={(n) => setQty(r.variantId, Math.min(n, r.variant!.stock))} /> : <View />}
                  <IconButton icon={Trash2} label={`شيلي ${r.product?.name ?? 'القطعة'}`} color={c.muted} size={20} onPress={() => remove(r.variantId)} />
                </View>
              </View>
            </Card>
          ))}
        </Page>
      )}
    </View>
  );
}
