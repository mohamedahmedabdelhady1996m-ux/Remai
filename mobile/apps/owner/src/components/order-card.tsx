import { View } from 'react-native';
import { router } from 'expo-router';
import { PAY_NAME, Press, STATUS_NAME, Tag, Txt, c, dayTime, money, type Order, type OrderStatus, tr, SEP, say } from '@remai/core';
import { Thumbs } from './thumbs';

export const TONE: Record<OrderStatus, 'gold' | 'green' | 'rose' | 'plain'> = { new: 'rose', confirmed: 'gold', shipped: 'gold', delivered: 'green', cancelled: 'plain', returned: 'plain' };
export const pieces = (o: Order) => o.shop_order_items.reduce((n, i) => n + i.qty, 0);

export function OrderCard({ o }: { o: Order }) {
  return (
    <Press depth={0.98} accessibilityRole="link" accessibilityLabel={tr(`طلب ${o.id}، ${o.customer_name}، ${STATUS_NAME[o.status]}`, `Order ${o.id}, ${o.customer_name}, ${STATUS_NAME[o.status]}`)} onPress={() => router.push(`/order/${o.id}`)}
      style={{ backgroundColor: c.paper, borderRadius: 18, padding: 12, flexDirection: 'row', gap: 12, alignItems: 'center' }}>
      <Thumbs items={o.shop_order_items} max={2} size={62} />
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <View style={{ flexDirection: 'row', gap: 8 }}><Txt v="strong" numberOfLines={1} style={{ flex: 1 }}>{o.customer_name}</Txt><Txt v="strong">{money(o.total)}</Txt></View>
        <Txt v="small" color={c.ink} numberOfLines={1}>{o.shop_order_items.map((i) => `${say(i.name)}${i.size ? ` (${say(i.size)})` : ''}${i.qty > 1 ? ` × ${i.qty}` : ''}`).join(SEP)}</Txt>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Txt v="small" numberOfLines={1} style={{ flex: 1 }}>{say(o.zone_name)}{SEP}{dayTime(o.created_at)}</Txt><Tag title={STATUS_NAME[o.status]} tone={TONE[o.status]} />
        </View>
        {o.pay_method && o.pay_method !== 'cash' && ['new', 'confirmed', 'shipped'].includes(o.status) ? <Tag title={o.cash_received_at ? tr('مدفوع', 'Paid') : tr(`مستني ${PAY_NAME[o.pay_method]}`, `Awaiting ${PAY_NAME[o.pay_method]}`)} tone={o.cash_received_at ? 'green' : 'plain'} /> : null}
      </View>
    </Press>
  );
}
