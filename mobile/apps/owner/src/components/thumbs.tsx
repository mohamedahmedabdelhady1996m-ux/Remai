import { View } from 'react-native';
import { Photo, Txt, c, num, type Order } from '@remai/core';

/** The pieces in an order, laid over each other like cards in a hand. */
export function Thumbs({ items, max = 3, size = 54, edge = c.paper }: { items: Order['shop_order_items']; max?: number; size?: number; edge?: string }) {
  const more = items.length - max;
  const box = { width: size, height: size * 1.2, borderRadius: 10, borderWidth: 2, borderColor: edge } as const;
  return (
    <View style={{ flexDirection: 'row' }}>
      {items.slice(0, max).map((i, n) => <Photo key={i.id} path={i.image} small accessible={false} style={[box, { marginStart: n ? -size * 0.42 : 0 }]} />)}
      {more > 0 ? <View style={[box, { marginStart: -size * 0.42, backgroundColor: c.box, alignItems: 'center', justifyContent: 'center' }]}><Txt v="strong" color={c.goldLight}>+{num(more)}</Txt></View> : null}
    </View>
  );
}
