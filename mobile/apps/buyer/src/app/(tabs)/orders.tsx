import { Pressable, RefreshControl, View } from 'react-native';
import { router } from 'expo-router';
import { Package } from '@remai/core/src/icons';
import { Bar, Card, Empty, Failed, Loading, Page, Photo, RibbonProgress, STATUS_NAME, Tag, Txt, c, day, money, useSession } from '@remai/core';
import { useOrders } from '../../lib/data';

export default function Orders() {
  const session = useSession();
  const q = useOrders();
  const none = <Empty icon={Package} title="لسه مفيش طلبات" text="أول طلب ليكي هتتابعيه من هنا خطوة بخطوة." action="اتفرجي على المتجر" onAction={() => router.navigate('/shop')} />;
  return (
    <View style={{ flex: 1 }}>
      <Bar title="طلباتي" />
      <Page refresh={<RefreshControl refreshing={q.isRefetching} onRefresh={() => void q.refetch()} tintColor={c.gold} />}>
        {session === undefined ? <Loading /> : session === null ? none : q.isError ? <Failed error={q.error} retry={() => q.refetch()} /> : !q.data ? <Loading /> : !q.data.length ? none
          : q.data.map((o) => (
            <Pressable key={o.id} accessibilityRole="link" accessibilityLabel={`طلب ${o.id}، ${STATUS_NAME[o.status]}`} onPress={() => router.push(`/order/${o.id}`)}>
              <Card>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <View><Txt v="strong">طلب {o.id}</Txt><Txt v="small">{day(o.created_at)}</Txt></View>
                  <Txt v="strong">{money(o.total)}</Txt>
                </View>
                {o.status === 'cancelled' || o.status === 'returned' ? <Tag title={STATUS_NAME[o.status]} tone="rose" /> : o.status !== 'delivered' ? <RibbonProgress status={o.status} /> : <Tag title="اتسلّم" tone="green" />}
                <View style={{ flexDirection: 'row', gap: 6 }}>{o.shop_order_items.slice(0, 5).map((i) => <Photo key={i.id} path={i.image} small style={{ width: 62, height: 80, borderRadius: 12 }} />)}</View>
              </Card>
            </Pressable>
          ))}
      </Page>
    </View>
  );
}
