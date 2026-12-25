import { useState } from 'react';
import { Linking, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { MessageCircle } from '@remai/core/src/icons';
import { Bar, Button, Card, Chip, Failed, Line, Loading, PAY_NAME, Page, Photo, RETURN_NAME, RibbonProgress, Sheet, Stepper, Tag, Txt, c, call, confirm, dayTime, money, notify, notifyError, num, waLink, type OrderItem, tr, SEP, say } from '@remai/core';
import { Room } from '../../components/room';
import { Transfer } from '../../components/transfer';
import { Wrap } from '../../components/wrap';
import { useWide } from '../../lib/wide';
import { useOrder, useSettings } from '../../lib/data';

/** What the store receives is always the Arabic. */
const REASONS = [['المقاس مش مناسب', 'The size is not right'], ['فيها عيب', 'It has a defect'], ['مختلفة عن الصورة', 'It differs from the photo'], ['غيّرت رأيي', 'I changed my mind']];

export default function OrderScreen() {
  const { id, fresh } = useLocalSearchParams<{ id: string; fresh?: string }>();
  const qc = useQueryClient(), { wide } = useWide();
  const q = useOrder(Number(id));
  const settings = useSettings().data;
  const [busy, setBusy] = useState(false);
  const [item, setItem] = useState<OrderItem | null>(null);
  const [qty, setQty] = useState(1);
  const [reason, setReason] = useState('');
  const [wrapped, setWrapped] = useState(fresh === '1');
  const [leaving, setLeaving] = useState(false);
  const o = q.data;
  const owed = !!o && !!settings && o.pay_method !== 'cash' && !!o.pay_method && !o.cash_received_at && ['new', 'confirmed', 'shipped'].includes(o.status);
  const gift = wrapped ? (
    <Wrap leaving={leaving} onGone={() => { setWrapped(false); router.setParams({ fresh: undefined }); }}>
      <View style={{ flex: 1, paddingHorizontal: 28, paddingBottom: 34, justifyContent: 'flex-end', gap: wide ? 20 : 30 }}>
        <View style={{ gap: 6 }}>
          <Txt v="hero" style={{ textAlign: 'center' }}>{tr('طلبك بقى عندنا', 'Your order is with us')}</Txt>
          <Txt color={c.ink} style={{ textAlign: 'center', fontSize: 16, lineHeight: 28 }}>{owed ? tr(`رقم الطلب ${id}. فاضل تحوّلي ${money(o.total)} ${PAY_NAME[o.pay_method]}، والرقم في الصفحة الجاية.`, `Order ${id}. What is left is to send ${money(o.total)} by ${PAY_NAME[o.pay_method]}. The number is on the next page.`) : tr(`رقم الطلب ${id}. هنكلمك${o ? ` على ${o.phone}` : ''} نأكّد معاكي قبل الشحن.`, `Order ${id}. We will call you${o ? ` on ${o.phone}` : ''} to confirm before shipping.`)}</Txt>
        </View>
        <Button title={owed ? tr('كمّلي الدفع', 'Go to payment') : tr('تابعي طلبك', 'Follow your order')} disabled={leaving} style={wide ? { alignSelf: 'center', width: 340 } : null} onPress={() => setLeaving(true)} />
      </View>
    </Wrap>
  ) : null;
  if (!o) return <View style={{ flex: 1 }}>{gift}<Bar back title={tr(`طلب ${id}`, `Order ${id}`)} />{q.isError ? <Failed error={q.error} retry={() => q.refetch()} /> : <Loading />}</View>;

  const reload = () => { q.refetch(); qc.invalidateQueries({ queryKey: ['orders'] }); };
  const run = async (f: () => Promise<unknown>, done: string) => {
    setBusy(true);
    try { await f(); notify(done); setItem(null); } catch (e) { notifyError(e); }
    setBusy(false); reload();
  };
  const cancel = async () => {
    if (await confirm({ title: tr('تلغي الطلب؟', 'Cancel the order?'), text: tr('القطع هترجع للمتجر وممكن حد تاني ياخدها.', 'The pieces go back to the store, and someone else may take them.'), yes: tr('الغي الطلب', 'Cancel the order'), danger: true })) run(() => call('cancel_my_order', { p_order: o.id }), tr('الطلب اتلغى', 'The order is cancelled'));
  };
  const leftOf = (i: OrderItem) => i.qty - o.shop_returns.filter((r) => r.item_id === i.id && r.status !== 'rejected').reduce((n, r) => n + r.qty, 0);
  const canReturn = o.status === 'delivered' && Date.now() < new Date(o.delivered_at!).getTime() + (settings?.return_days ?? 14) * 86_400_000;

  return (
    <Room>
      <Bar back title={tr(`طلب ${o.id}`, `Order ${o.id}`)} />
      <Page>
        <Card style={{ gap: 14 }}>
          <View>
            <Txt v="title">{fresh && o.status === 'new' ? tr('طلبك وصلنا', 'We have your order') : { new: tr('استلمنا طلبك', 'We have your order'), confirmed: tr('بنجهّز طلبك', 'Preparing your order'), shipped: tr('طلبك مع المندوب', 'Your order is with the courier'), delivered: tr('طلبك وصل', 'Your order has arrived'), cancelled: tr('الطلب اتلغى', 'The order is cancelled'), returned: tr('الطلب رجع للمتجر', 'The order went back to the store') }[o.status]}</Txt>
            <Txt color={c.muted}>{fresh && o.status === 'new' ? tr(`هنكلمك على ${o.phone} نأكّد معاكي قبل الشحن.`, `We will call you on ${o.phone} to confirm before shipping.`) : tr(`اتعمل ${dayTime(o.created_at)}`, `Placed: ${dayTime(o.created_at)}`)}</Txt>
          </View>
          <RibbonProgress status={o.status} />
        </Card>
        {owed ? <Transfer order={o} settings={settings} /> : null}
        <Card>
          {o.shop_order_items.map((i) => {
            const back = o.shop_returns.filter((r) => r.item_id === i.id);
            return (
              <View key={i.id} style={{ flexDirection: 'row', gap: 12 }}>
                <Photo path={i.image} small style={{ width: 74, height: 99, borderRadius: 4 }} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Txt v="strong">{i.name}</Txt>
                  <Txt v="small">{[say(i.color), say(i.size), `${tr('\u200f', '')}${i.qty} × ${num(i.unit_price)}`].filter(Boolean).join(SEP)}</Txt>
                  {back.map((r) => <Tag key={r.id} title={tr(`مرتجع ${r.qty}: ${RETURN_NAME[r.status]}`, `Return of ${r.qty}: ${RETURN_NAME[r.status]}`)} tone={r.status === 'approved' ? 'green' : r.status === 'rejected' ? 'rose' : 'gold'} />)}
                  {canReturn && leftOf(i) > 0 ? <Button kind="plain" title={tr('اطلبي استرجاع', 'Ask for a return')} style={{ alignSelf: 'flex-start', minHeight: 40, paddingHorizontal: 0, paddingVertical: 4 }} onPress={() => { setItem(i); setQty(1); setReason(''); }} /> : null}
                </View>
              </View>
            );
          })}
        </Card>
        <Card>
          <Line label={tr('القطع', 'Pieces')} value={num(o.subtotal)} />
          {o.discount ? <Line label={tr(`خصم ${o.coupon_code ?? ''}`, `Discount ${o.coupon_code ?? ''}`)} value={num(-o.discount)} color={c.green} /> : null}
          <Line label={tr('الشحن', 'Shipping')} value={o.shipping_fee ? num(o.shipping_fee) : tr('مجاني', 'Free')} />
          <Line strong label={o.pay_method && o.pay_method !== 'cash' ? (o.cash_received_at ? tr('الإجمالي، والتحويل وصلنا', 'Total, transfer received') : tr(`الإجمالي، ${PAY_NAME[o.pay_method]}`, `Total, ${PAY_NAME[o.pay_method]}`)) : tr('الإجمالي عند الاستلام', 'Total on delivery')} value={money(o.total)} />
        </Card>
        <Card><Txt v="strong">{o.customer_name}</Txt><Txt>{say(o.zone_name)}{SEP}{o.address}</Txt><Txt>{o.phone}</Txt></Card>
        {settings?.whatsapp ? <Button kind="outline" icon={MessageCircle} title={tr('كلّمينا على واتساب', 'Message us on WhatsApp')} onPress={() => Linking.openURL(waLink(settings.whatsapp, tr(`بخصوص طلب ${o.id}`, `About order ${o.id}`))).catch(notifyError)} /> : null}
        {o.status === 'new' && !o.cash_received_at ? <Button kind="danger" title={tr('الغي الطلب', 'Cancel the order')} busy={busy} onPress={cancel} /> : null}
      </Page>
      <Sheet open={!!item} onClose={() => setItem(null)} title={tr('طلب استرجاع', 'Ask for a return')}>
        <Txt>{item?.name}</Txt>
        {item && leftOf(item) > 1 ? <Stepper value={qty} max={leftOf(item)} onChange={setQty} /> : null}
        <Txt v="strong">{tr('إيه السبب؟', 'What is the reason?')}</Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{REASONS.map(([r, en]) => <Chip key={r} title={tr(r, en)} on={r === reason} onPress={() => setReason(r)} />)}</View>
        <Button title={tr('ابعتي الطلب', 'Send the request')} busy={busy} disabled={!reason} onPress={() => run(() => call('request_return', { p_item: item!.id, p_qty: qty, p_reason: reason }), tr('طلب الاسترجاع اتبعت', 'Your return request was sent'))} />
      </Sheet>
      {gift}
    </Room>
  );
}
