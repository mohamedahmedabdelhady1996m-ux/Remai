import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Square, SquareCheck, Truck } from '@remai/core/src/icons';
import { Bar, Button, Card, Empty, Failed, Line, Loading, Page, Txt, c, call, day, money, tr, say } from '@remai/core';
import { useAction, useUnpaid } from '../lib/data';

export default function Courier() {
  const q = useUnpaid();
  const { busy, run } = useAction();
  const [off, setOff] = useState<number[]>([]); // everything starts selected
  const list = q.data ?? [];
  const on = list.filter((o) => !off.includes(o.id));
  const total = on.reduce((n, o) => n + o.total, 0);
  return (
    <View style={{ flex: 1 }}>
      <Bar back title={tr('فلوس مع المندوب', 'Money with the courier')} />
      <Page footer={list.length ? <><Line strong label={tr(`${on.length} طلب`, `${on.length} ${on.length === 1 ? 'order' : 'orders'}`)} value={money(total)} /><Button title={tr('استلمت الفلوس', 'I received the money')} busy={busy} disabled={!on.length} onPress={() => run(() => call('receive_cash', { p_orders: on.map((o) => o.id) }), tr('الفلوس اتسجلت في الخزنة', 'Money added to the cash'))} /></> : undefined}>
        {q.isError ? <Failed error={q.error} retry={() => q.refetch()} /> : !q.data ? <Loading /> : !list.length ? <Empty icon={Truck} title={tr('مفيش فلوس مع المندوب', 'No money with the courier')} text={tr('الطلبات اللي اتسلّمت كلها فلوسها وصلت.', 'Every delivered order has been paid.')} /> : <>
          <Txt color={c.muted}>{tr('شيل العلامة من أي طلب لسه فلوسه ما وصلتش.', 'Untick any order whose money has not reached you.')}</Txt>
          {list.map((o) => { const sel = !off.includes(o.id); return (
            <Pressable key={o.id} accessibilityRole="checkbox" accessibilityLabel={tr(`طلب ${o.id}، ${money(o.total)}`, `Order ${o.id}, ${money(o.total)}`)} accessibilityState={{ checked: sel }} onPress={() => setOff((l) => (sel ? [...l, o.id] : l.filter((x) => x !== o.id)))}>
              <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                {sel ? <SquareCheck size={24} color={c.goldInk} /> : <Square size={24} color={c.muted} />}
                <View style={{ flex: 1 }}><Txt v="strong">{o.customer_name}</Txt><Txt v="small">{tr(`طلب ${o.id}، ${o.zone_name}، اتسلّم ${day(o.delivered_at!)}`, `Order ${o.id}, ${say(o.zone_name)}, delivered: ${day(o.delivered_at!)}`)}</Txt></View><Txt v="strong">{money(o.total)}</Txt>
              </Card>
            </Pressable>
          ); })}
        </>}
      </Page>
    </View>
  );
}
