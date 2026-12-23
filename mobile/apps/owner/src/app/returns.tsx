import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Undo2 } from '@remai/core/src/icons';
import { Bar, Button, Card, Empty, Failed, Loading, Page, Photo, RETURN_NAME, Sheet, Tag, Toggle, Txt, c, call, day, money } from '@remai/core';
import { useAction, useIsOwner, useReturns, type ReturnFull } from '../lib/data';

export default function Returns() {
  const q = useReturns();
  const owner = useIsOwner();
  const { busy, run } = useAction();
  const [r, setR] = useState<ReturnFull | null>(null);
  const [restock, setRestock] = useState(true);
  const decide = async (approve: boolean) => { if (await run(() => call('resolve_return', { p_return: r!.id, p_approve: approve, p_restock: restock }), approve ? 'المرتجع اتقبل واتخصم من الحساب' : 'المرتجع اترفض')) setR(null); };
  return (
    <View style={{ flex: 1 }}>
      <Bar back title="المرتجعات" />
      <Page>
        {q.isError ? <Failed error={q.error} retry={() => q.refetch()} /> : !q.data ? <Loading /> : !q.data.length ? <Empty icon={Undo2} title="مفيش مرتجعات" text="لما عميلة تطلب استرجاع قطعة هتظهر هنا." />
          : [...q.data].sort((a, b) => Number(b.status === 'pending') - Number(a.status === 'pending')).map((x) => (
            <Card key={x.id}>
              <Pressable accessibilityRole="link" onPress={() => router.push(`/order/${x.order_id}`)} style={{ flexDirection: 'row', gap: 12 }}>
                <Photo path={x.shop_order_items.image} small style={{ width: 60, height: 76, borderRadius: 8 }} />
                <View style={{ flex: 1 }}>
                  <Txt v="strong">{x.shop_order_items.name}{x.shop_order_items.size ? `، ${x.shop_order_items.size}` : ''} × {x.qty}</Txt>
                  <Txt>{x.reason}</Txt><Txt v="small">{x.shop_orders.customer_name}، طلب {x.order_id}، {day(x.created_at)}</Txt>
                </View>
                <Txt v="strong">{money(x.refund_amount)}</Txt>
              </Pressable>
              {x.status === 'pending' && owner ? <Button kind="outline" title="راجع المرتجع" onPress={() => { setR(x); setRestock(x.reason !== 'فيها عيب'); }} /> : <Tag title={RETURN_NAME[x.status]} tone={x.status === 'approved' ? 'green' : x.status === 'rejected' ? 'rose' : 'gold'} />}
            </Card>
          ))}
      </Page>
      <Sheet open={!!r} onClose={() => setR(null)} title="مراجعة المرتجع">
        <Txt color={c.muted}>اقبله بعد ما القطعة توصلك وتفحصها. {r ? money(r.refund_amount) : ''} هتتخصم من الخزنة ومن الأرباح.</Txt>
        <Toggle label="رجّع القطعة للمخزون" hint="اقفلها لو القطعة فيها عيب." value={restock} onChange={setRestock} />
        <Button title="اقبل ورجّع الفلوس" busy={busy} onPress={() => decide(true)} />
        <Button kind="danger" title="ارفض المرتجع" disabled={busy} onPress={() => decide(false)} />
      </Sheet>
    </View>
  );
}
