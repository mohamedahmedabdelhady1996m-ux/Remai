import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Card, STATUS_NAME, Tag, Txt, c, dayTime, money, type Order, type OrderStatus } from '@remai/core';

export const TONE: Record<OrderStatus, 'gold' | 'green' | 'rose' | 'plain'> = { new: 'rose', confirmed: 'gold', shipped: 'gold', delivered: 'green', cancelled: 'plain', returned: 'plain' };
export const pieces = (o: Order) => o.shop_order_items.reduce((n, i) => n + i.qty, 0);

export function OrderCard({ o }: { o: Order }) {
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={`طلب ${o.id}، ${o.customer_name}، ${STATUS_NAME[o.status]}`} onPress={() => router.push(`/order/${o.id}`)} style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}>
      <Card style={{ gap: 4 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}><Txt v="strong" numberOfLines={1} style={{ flex: 1 }}>{o.customer_name}</Txt><Txt v="strong">{money(o.total)}</Txt></View>
        <Txt v="small" numberOfLines={1}>{o.shop_order_items.map((i) => `${i.name}${i.size ? ` (${i.size})` : ''}${i.qty > 1 ? ` × ${i.qty}` : ''}`).join('، ')}</Txt>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Txt v="small" color={c.muted}>طلب {o.id}، {o.zone_name}، {dayTime(o.created_at)}</Txt><Tag title={STATUS_NAME[o.status]} tone={TONE[o.status]} />
        </View>
      </Card>
    </Pressable>
  );
}
