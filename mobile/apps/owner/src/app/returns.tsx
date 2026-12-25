import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Undo2 } from '@remai/core/src/icons';
import { Bar, Button, Card, Empty, Failed, Loading, Page, Photo, RETURN_NAME, Sheet, Tag, Toggle, Txt, c, call, day, money, tr, SEP, say } from '@remai/core';
import { useAction, useIsOwner, useReturns, type ReturnFull } from '../lib/data';

export default function Returns() {
  const q = useReturns();
  const owner = useIsOwner();
  const { busy, run } = useAction();
  const [r, setR] = useState<ReturnFull | null>(null);
  const [restock, setRestock] = useState(true);
  const decide = async (approve: boolean) => { if (await run(() => call('resolve_return', { p_return: r!.id, p_approve: approve, p_restock: restock }), approve ? tr('المرتجع اتقبل واتخصم من الحساب', 'Return accepted and taken off the accounts') : tr('المرتجع اترفض', 'Return declined'))) setR(null); };
  return (
    <View style={{ flex: 1 }}>
      <Bar back title={tr('المرتجعات', 'Returns')} />
      <Page>
        {q.isError ? <Failed error={q.error} retry={() => q.refetch()} /> : !q.data ? <Loading /> : !q.data.length ? <Empty icon={Undo2} title={tr('مفيش مرتجعات', 'No returns')} text={tr('لما عميلة تطلب استرجاع قطعة هتظهر هنا.', 'When a customer asks to return a piece, it shows here.')} />
          : [...q.data].sort((a, b) => Number(b.status === 'pending') - Number(a.status === 'pending')).map((x) => (
            <Card key={x.id}>
              <Pressable accessibilityRole="link" onPress={() => router.push(`/order/${x.order_id}`)} style={{ flexDirection: 'row', gap: 12 }}>
                <Photo path={x.shop_order_items.image} small style={{ width: 60, height: 76, borderRadius: 8 }} />
                <View style={{ flex: 1 }}>
                  <Txt v="strong">{say(x.shop_order_items.name)}{x.shop_order_items.size ? SEP + say(x.shop_order_items.size) : ''} × {x.qty}</Txt>
                  <Txt>{say(x.reason)}</Txt><Txt v="small">{[x.shop_orders.customer_name, `${tr('طلب', 'order')} ${x.order_id}`, day(x.created_at)].join(SEP)}</Txt>
                </View>
                <Txt v="strong">{money(x.refund_amount)}</Txt>
              </Pressable>
              {x.status === 'pending' && owner ? <Button kind="outline" title={tr('راجع المرتجع', 'Review the return')} onPress={() => { setR(x); setRestock(x.reason !== 'فيها عيب'); }} /> : <Tag title={RETURN_NAME[x.status]} tone={x.status === 'approved' ? 'green' : x.status === 'rejected' ? 'rose' : 'gold'} />}
            </Card>
          ))}
      </Page>
      <Sheet open={!!r} onClose={() => setR(null)} title={tr('مراجعة المرتجع', 'Review the return')}>
        <Txt color={c.muted}>{tr(`اقبله بعد ما القطعة توصلك وتفحصها. ${r ? money(r.refund_amount) : ''} هتتخصم من الخزنة ومن الأرباح.`, `Accept it once the piece is back and you have checked it. ${r ? money(r.refund_amount) : ''} comes out of the cash and out of profit.`)}</Txt>
        <Toggle label={tr('رجّع القطعة للمخزون', 'Put the piece back in stock')} hint={tr('اقفلها لو القطعة فيها عيب.', 'Turn off if the piece is faulty.')} value={restock} onChange={setRestock} />
        <Button title={tr('اقبل ورجّع الفلوس', 'Accept and refund')} busy={busy} onPress={() => decide(true)} />
        <Button kind="danger" title={tr('ارفض المرتجع', 'Decline the return')} disabled={busy} onPress={() => decide(false)} />
      </Sheet>
    </View>
  );
}
