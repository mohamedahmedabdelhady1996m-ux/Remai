import { Linking, Share, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Banknote, MessageCircle, Phone, Share2 } from '@remai/core/src/icons';
import { Bar, Button, Card, Failed, IconButton, Line, Loading, PAY_NAME, Page, Photo, RETURN_NAME, RibbonProgress, STATUS_NAME, Tag, Txt, c, call, confirm, dayTime, money, notifyError, num, waLink, type Order, type OrderStatus, tr, SEP, say } from '@remai/core';
import { useAction, useIsOwner, useOrder } from '../../lib/data';

const NEXT: Partial<Record<OrderStatus, { to: OrderStatus; title: string; done: string }>> = {
  new: { to: 'confirmed', title: tr('أكّد الطلب', 'Confirm the order'), done: tr('الطلب اتأكد', 'Order confirmed') },
  confirmed: { to: 'shipped', title: tr('سلّمته للمندوب', 'Handed to the courier'), done: tr('الطلب مع المندوب', 'The order is with the courier') },
  shipped: { to: 'delivered', title: tr('العميلة استلمت', 'Customer received it'), done: tr('الطلب اتسلّم', 'Order delivered') },
};
const BACK: Partial<Record<OrderStatus, OrderStatus>> = { confirmed: 'new', shipped: 'confirmed', delivered: 'shipped' };

/** For the courier: in Arabic, whatever language the app is in. */
const label = (o: Order) => [`طلب ${o.id}`, o.customer_name, o.phone, `${o.zone_name}، ${o.address}`, '',
  ...o.shop_order_items.map((i) => `${i.qty} × ${i.name}${[i.color, i.size].filter(Boolean).map((x) => ` ${x}`).join('')}`), '', o.cash_received_at ? 'مدفوع بالكامل، ماتحصّلش حاجة' : `المطلوب تحصيله: ${num(o.total)} ج.م`, o.note ? `ملاحظة: ${o.note}` : ''].join('\n').trim();

export default function OrderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useOrder(Number(id));
  const owner = useIsOwner();
  const { busy, run } = useAction();
  const o = q.data;
  if (!o) return <View style={{ flex: 1 }}><Bar back title={tr(`طلب ${id}`, `Order ${id}`)} />{q.isError ? <Failed error={q.error} retry={() => q.refetch()} /> : <Loading />}</View>;
  const next = NEXT[o.status], transfer = !!o.pay_method && o.pay_method !== 'cash', paid = !!o.cash_received_at;
  const move = (to: OrderStatus, done: string) => run(() => call('set_order_status', { p_order: o.id, p_status: to }), done);
  const stop = async () => {
    const door = o.status === 'shipped';
    if (await confirm({ title: door ? tr('العميلة رفضت الاستلام؟', 'Did the customer refuse the order?') : tr('تلغي الطلب؟', 'Cancel the order?'), text: paid ? tr(`القطع هترجع للمخزون. العميلة دافعة ${money(o.total)}: رجّعهم لها، وهيتسجلوا خارجين من الخزنة.`, `The pieces go back to stock. The customer paid ${money(o.total)}: send it back to them, and it is recorded as cash out.`) : tr('القطع هترجع للمخزون ومش هتقدر ترجّع الطلب.', 'The pieces go back to stock, and this can’t be undone.'), yes: door ? tr('سجّله مرتجع', 'Record as returned') : tr('الغي الطلب', 'Cancel the order'), danger: true }))
      move(door ? 'returned' : 'cancelled', door ? tr('الطلب رجع والمخزون اتعدّل', 'Order returned and stock updated') : tr('الطلب اتلغى والمخزون اتعدّل', 'Order cancelled and stock updated'));
  };
  const arrived = async () => {
    if (await confirm({ title: tr(`${money(o.total)} وصلوا ${PAY_NAME[o.pay_method]}؟`, `Did ${money(o.total)} arrive by ${PAY_NAME[o.pay_method]}?`), text: tr('اتأكد من الرصيد الأول. المبلغ هيتسجل في الخزنة.', 'Check your balance first. The amount is added to the cash.'), yes: tr('أيوه، وصلوا', 'Yes, it arrived') })) run(() => call('receive_cash', { p_orders: [o.id] }), tr('التحويل اتسجل في الخزنة', 'Transfer added to the cash'));
  };
  const undo = async () => {
    const to = BACK[o.status]!;
    if (await confirm({ title: tr(`ترجّع الطلب لحالة "${STATUS_NAME[to]}"؟`, `Move the order back to “${STATUS_NAME[to]}”?`), yes: tr('رجّعه خطوة', 'Move back a step') })) move(to, tr('الطلب رجع خطوة', 'Order moved back a step'));
  };
  return (
    <View style={{ flex: 1 }}>
      <Bar back title={tr(`طلب ${o.id}`, `Order ${o.id}`)} right={<IconButton icon={Share2} label={tr('ابعت بيانات التوصيل', 'Send the delivery details')} color={c.ink} onPress={() => Share.share({ message: label(o) }).catch(() => {})} />} />
      <Page footer={next ? <Button title={next.title} busy={busy} onPress={() => move(next.to, next.done)} />
        : owner && o.status === 'delivered' && !o.cash_received_at ? <Button title={tr(`استلمت ${money(o.total)}`, `I received ${money(o.total)}`)} busy={busy} onPress={() => run(() => call('receive_cash', { p_orders: [o.id] }), tr('الفلوس اتسجلت في الخزنة', 'Money added to the cash'))} /> : undefined}>
        <Card>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Txt color={c.muted}>{dayTime(o.created_at)}</Txt>
            {paid ? <Tag title={tr('فلوسه وصلت', 'Paid')} tone="green" /> : o.status === 'delivered' && !transfer ? <Tag title={tr('فلوسه مع المندوب', 'Money with courier')} /> : null}
          </View>
          {o.status === 'cancelled' || o.status === 'returned' ? <Txt v="heading" color={c.rose}>{STATUS_NAME[o.status]}</Txt> : <RibbonProgress status={o.status} />}
        </Card>
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ flex: 1 }}><Txt v="heading">{o.customer_name}</Txt><Txt>{o.phone}</Txt></View>
            {o.phone ? <>
              <IconButton icon={Phone} label={tr('اتصل بالعميلة', 'Call the customer')} color={c.goldInk} onPress={() => Linking.openURL(`tel:${o.phone}`).catch(notifyError)} />
              <IconButton icon={MessageCircle} label={tr('كلّمها واتساب', 'WhatsApp the customer')} color={c.goldInk} onPress={() => Linking.openURL(waLink(o.phone, `أهلاً ${o.customer_name}، معاكي ريماي بخصوص طلب ${o.id} بإجمالي ${num(o.total)} ج.م.`)).catch(notifyError)} />
            </> : null}
          </View>
          <Txt selectable>{say(o.zone_name)}{SEP}{o.address}</Txt>
          {o.note ? <View style={{ backgroundColor: c.goldTint, borderRadius: 10, padding: 10 }}><Txt>{o.note}</Txt></View> : null}
        </Card>
        <Card>
          {o.shop_order_items.map((i) => (
            <View key={i.id} style={{ flexDirection: 'row', gap: 12 }}>
              <Photo path={i.image} small style={{ width: 60, height: 76, borderRadius: 8 }} />
              <View style={{ flex: 1 }}>
                <Txt v="strong">{say(i.name)}</Txt><Txt>{[say(i.color), say(i.size), `${tr('\u200f', '')}${i.qty} × ${num(i.unit_price)}`].filter(Boolean).join(SEP)}</Txt>
                {o.shop_returns.filter((r) => r.item_id === i.id).map((r) => <Tag key={r.id} title={tr(`مرتجع ${r.qty}: ${RETURN_NAME[r.status]}`, `Return of ${r.qty}: ${RETURN_NAME[r.status]}`)} tone={r.status === 'approved' ? 'green' : 'gold'} />)}
              </View>
            </View>
          ))}
        </Card>
        <Card>
          <Line label={tr('القطع', 'Pieces')} value={num(o.subtotal)} />
          {o.discount ? <Line label={tr(`خصم ${o.coupon_code ?? ''}`, `Discount ${o.coupon_code ?? ''}`)} value={num(-o.discount)} /> : null}
          <Line label={tr('الشحن', 'Shipping')} value={num(o.shipping_fee)} /><Line strong label={paid ? tr('مدفوع', 'Paid') : tr('المطلوب تحصيله', 'To collect')} value={money(o.total)} />
          {o.pay_method ? <Line label={tr('طريقة الدفع', 'Payment')} value={PAY_NAME[o.pay_method]} /> : null}
        </Card>
        {transfer && !paid && next ? <Card style={{ backgroundColor: c.goldTint }}>
          <Txt v="heading">{tr(`مستنيين تحويل ${PAY_NAME[o.pay_method]}`, `Waiting for ${PAY_NAME[o.pay_method]}`)}</Txt>
          <Txt>{owner ? tr('لما المبلغ يظهر في رصيدك سجّله هنا، والعميلة هتشوف إنه وصل.', 'When the amount shows in your balance, record it here and the customer will see it arrived.') : tr('صاحبة المتجر هي اللي بتأكّد إن التحويل وصل.', 'The store owner confirms that the transfer arrived.')}</Txt>
          {owner ? <Button kind="outline" icon={Banknote} title={tr('التحويل وصل', 'The transfer arrived')} disabled={busy} onPress={arrived} /> : null}
        </Card> : null}
        {next ? <Button kind="danger" title={o.status === 'shipped' ? tr('رفضت الاستلام', 'Refused at the door') : tr('الغي الطلب', 'Cancel the order')} disabled={busy} onPress={stop} /> : null}
        {BACK[o.status] && (!paid || transfer) ? <Button kind="plain" title={tr('رجّعه خطوة', 'Move back a step')} disabled={busy} onPress={undo} /> : null}
      </Page>
    </View>
  );
}
