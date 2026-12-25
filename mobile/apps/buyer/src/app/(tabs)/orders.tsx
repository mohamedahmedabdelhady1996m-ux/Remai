import { Pressable, RefreshControl, View } from 'react-native';
import { router } from 'expo-router';
import { EmptyScene } from '../../components/empty-scene';
import { Bar, Card, Failed, Loading, Page, Photo, RibbonProgress, STATUS_NAME, Tag, Txt, c, day, money, useSession, tr } from '@remai/core';
import { Room } from '../../components/room';
import { useOrders } from '../../lib/data';

export default function Orders() {
  const session = useSession();
  const q = useOrders();
  if (session === null || (q.data && !q.data.length)) return <EmptyScene name={tr('طلباتي', 'Orders')} title={tr('لسه مفيش طلبات', 'No orders yet')} text={tr('أول طلب ليكي هتتابعيه من هنا خطوة بخطوة.', 'You will follow your first order here, step by step.')} pick={1} />;
  return (
    <Room>
      <Bar title={tr('طلباتي', 'Orders')} />
      <Page refresh={<RefreshControl refreshing={q.isRefetching} onRefresh={() => void q.refetch()} tintColor={c.gold} />}>
        {q.isError ? <Failed error={q.error} retry={() => q.refetch()} /> : !q.data ? <Loading /> 
          : q.data.map((o) => (
            <Pressable key={o.id} accessibilityRole="link" accessibilityLabel={tr(`طلب ${o.id}، ${STATUS_NAME[o.status]}`, `Order ${o.id}, ${STATUS_NAME[o.status]}`)} onPress={() => router.push(`/order/${o.id}`)}>
              <Card>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <View><Txt v="strong">{tr('طلب', 'Order')} {o.id}</Txt><Txt v="small">{day(o.created_at)}</Txt></View>
                  <Txt v="strong">{money(o.total)}</Txt>
                </View>
                {o.status === 'cancelled' || o.status === 'returned' ? <Tag title={STATUS_NAME[o.status]} tone="rose" /> : o.status !== 'delivered' ? <RibbonProgress status={o.status} /> : <Tag title={tr('اتسلّم', 'Delivered')} tone="green" />}
                <View style={{ flexDirection: 'row', gap: 6 }}>{o.shop_order_items.slice(0, 5).map((i) => <Photo key={i.id} path={i.image} small style={{ width: 62, height: 80, borderRadius: 12 }} />)}</View>
              </Card>
            </Pressable>
          ))}
      </Page>
    </Room>
  );
}
