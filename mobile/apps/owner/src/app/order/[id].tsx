import { Linking, Share, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Banknote, MessageCircle, Phone, Share2 } from '@remai/core/src/icons';
import { Bar, Button, Card, Failed, IconButton, Line, Loading, PAY_NAME, Page, Photo, RETURN_NAME, RibbonProgress, STATUS_NAME, Tag, Txt, c, call, confirm, dayTime, money, notifyError, num, waLink, type Order, type OrderStatus } from '@remai/core';
import { useAction, useIsOwner, useOrder } from '../../lib/data';

const NEXT: Partial<Record<OrderStatus, { to: OrderStatus; title: string; done: string }>> = {
  new: { to: 'confirmed', title: 'أكّد الطلب', done: 'الطلب اتأكد' },
  confirmed: { to: 'shipped', title: 'سلّمته للمندوب', done: 'الطلب مع المندوب' },
  shipped: { to: 'delivered', title: 'العميلة استلمت', done: 'الطلب اتسلّم' },
};
const BACK: Partial<Record<OrderStatus, OrderStatus>> = { confirmed: 'new', shipped: 'confirmed', delivered: 'shipped' };

const label = (o: Order) => [`طلب ${o.id}`, o.customer_name, o.phone, `${o.zone_name}، ${o.address}`, '',
  ...o.shop_order_items.map((i) => `${i.qty} × ${i.name}${[i.color, i.size].filter(Boolean).map((x) => ` ${x}`).join('')}`), '', o.cash_received_at ? 'مدفوع بالكامل، ماتحصّلش حاجة' : `المطلوب تحصيله: ${money(o.total)}`, o.note ? `ملاحظة: ${o.note}` : ''].join('\n').trim();

export default function OrderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useOrder(Number(id));
  const owner = useIsOwner();
  const { busy, run } = useAction();
  const o = q.data;
  if (!o) return <View style={{ flex: 1 }}><Bar back title={`طلب ${id}`} />{q.isError ? <Failed error={q.error} retry={() => q.refetch()} /> : <Loading />}</View>;
  const next = NEXT[o.status], transfer = !!o.pay_method && o.pay_method !== 'cash', paid = !!o.cash_received_at;
  const move = (to: OrderStatus, done: string) => run(() => call('set_order_status', { p_order: o.id, p_status: to }), done);
  const stop = async () => {
    const door = o.status === 'shipped';
    if (await confirm({ title: door ? 'العميلة رفضت الاستلام؟' : 'تلغي الطلب؟', text: paid ? `القطع هترجع للمخزون. العميلة دافعة ${money(o.total)}: رجّعهم لها، وهيتسجلوا خارجين من الخزنة.` : 'القطع هترجع للمخزون ومش هتقدر ترجّع الطلب.', yes: door ? 'سجّله مرتجع' : 'الغي الطلب', danger: true }))
      move(door ? 'returned' : 'cancelled', door ? 'الطلب رجع والمخزون اتعدّل' : 'الطلب اتلغى والمخزون اتعدّل');
  };
  const arrived = async () => {
    if (await confirm({ title: `${money(o.total)} وصلوا ${PAY_NAME[o.pay_method]}؟`, text: 'اتأكد من الرصيد الأول. المبلغ هيتسجل في الخزنة.', yes: 'أيوه، وصلوا' })) run(() => call('receive_cash', { p_orders: [o.id] }), 'التحويل اتسجل في الخزنة');
  };
  const undo = async () => {
    const to = BACK[o.status]!;
    if (await confirm({ title: `ترجّع الطلب لحالة "${STATUS_NAME[to]}"؟`, yes: 'رجّعه خطوة' })) move(to, 'الطلب رجع خطوة');
  };
  return (
    <View style={{ flex: 1 }}>
      <Bar back title={`طلب ${o.id}`} right={<IconButton icon={Share2} label="ابعت بيانات التوصيل" color={c.ink} onPress={() => Share.share({ message: label(o) }).catch(() => {})} />} />
      <Page footer={next ? <Button title={next.title} busy={busy} onPress={() => move(next.to, next.done)} />
        : owner && o.status === 'delivered' && !o.cash_received_at ? <Button title={`استلمت ${money(o.total)}`} busy={busy} onPress={() => run(() => call('receive_cash', { p_orders: [o.id] }), 'الفلوس اتسجلت في الخزنة')} /> : undefined}>
        <Card>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Txt color={c.muted}>{dayTime(o.created_at)}</Txt>
            {paid ? <Tag title="فلوسه وصلت" tone="green" /> : o.status === 'delivered' && !transfer ? <Tag title="فلوسه مع المندوب" /> : null}
          </View>
          {o.status === 'cancelled' || o.status === 'returned' ? <Txt v="heading" color={c.rose}>{STATUS_NAME[o.status]}</Txt> : <RibbonProgress status={o.status} />}
        </Card>
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ flex: 1 }}><Txt v="heading">{o.customer_name}</Txt><Txt>{o.phone}</Txt></View>
            {o.phone ? <>
              <IconButton icon={Phone} label="اتصل بالعميلة" color={c.goldInk} onPress={() => Linking.openURL(`tel:${o.phone}`).catch(notifyError)} />
              <IconButton icon={MessageCircle} label="كلّمها واتساب" color={c.goldInk} onPress={() => Linking.openURL(waLink(o.phone, `أهلاً ${o.customer_name}، معاكي ريماي بخصوص طلب ${o.id} بإجمالي ${money(o.total)}.`)).catch(notifyError)} />
            </> : null}
          </View>
          <Txt selectable>{o.zone_name}، {o.address}</Txt>
          {o.note ? <View style={{ backgroundColor: c.goldTint, borderRadius: 10, padding: 10 }}><Txt>{o.note}</Txt></View> : null}
        </Card>
        <Card>
          {o.shop_order_items.map((i) => (
            <View key={i.id} style={{ flexDirection: 'row', gap: 12 }}>
              <Photo path={i.image} small style={{ width: 60, height: 76, borderRadius: 8 }} />
              <View style={{ flex: 1 }}>
                <Txt v="strong">{i.name}</Txt><Txt>{[i.color, i.size, `\u200f${i.qty} × ${num(i.unit_price)}`].filter(Boolean).join('، ')}</Txt>
                {o.shop_returns.filter((r) => r.item_id === i.id).map((r) => <Tag key={r.id} title={`مرتجع ${r.qty}: ${RETURN_NAME[r.status]}`} tone={r.status === 'approved' ? 'green' : 'gold'} />)}
              </View>
            </View>
          ))}
        </Card>
        <Card>
          <Line label="القطع" value={num(o.subtotal)} />
          {o.discount ? <Line label={`خصم ${o.coupon_code ?? ''}`} value={num(-o.discount)} /> : null}
          <Line label="الشحن" value={num(o.shipping_fee)} /><Line strong label={paid ? 'مدفوع' : 'المطلوب تحصيله'} value={money(o.total)} />
          {o.pay_method ? <Line label="طريقة الدفع" value={PAY_NAME[o.pay_method]} /> : null}
        </Card>
        {transfer && !paid && next ? <Card style={{ backgroundColor: c.goldTint }}>
          <Txt v="heading">{`مستنيين تحويل ${PAY_NAME[o.pay_method]}`}</Txt>
          <Txt>{owner ? 'لما المبلغ يظهر في رصيدك سجّله هنا، والعميلة هتشوف إنه وصل.' : 'صاحبة المتجر هي اللي بتأكّد إن التحويل وصل.'}</Txt>
          {owner ? <Button kind="outline" icon={Banknote} title="التحويل وصل" disabled={busy} onPress={arrived} /> : null}
        </Card> : null}
        {next ? <Button kind="danger" title={o.status === 'shipped' ? 'رفضت الاستلام' : 'الغي الطلب'} disabled={busy} onPress={stop} /> : null}
        {BACK[o.status] && (!paid || transfer) ? <Button kind="plain" title="رجّعه خطوة" disabled={busy} onPress={undo} /> : null}
      </Page>
    </View>
  );
}
