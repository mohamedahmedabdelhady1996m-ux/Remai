import { useState } from 'react';
import { Linking, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { MessageCircle } from '@remai/core/src/icons';
import { Bar, Button, Card, Chip, Failed, Line, Loading, PAY_NAME, Page, Photo, RETURN_NAME, RibbonProgress, Sheet, Stepper, Tag, Txt, c, call, confirm, dayTime, money, notify, notifyError, num, waLink, type OrderItem } from '@remai/core';
import { Room } from '../../components/room';
import { Transfer } from '../../components/transfer';
import { Wrap } from '../../components/wrap';
import { useWide } from '../../lib/wide';
import { useOrder, useSettings } from '../../lib/data';

const REASONS = ['المقاس مش مناسب', 'فيها عيب', 'مختلفة عن الصورة', 'غيّرت رأيي'];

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
          <Txt v="hero" style={{ textAlign: 'center' }}>طلبك بقى عندنا</Txt>
          <Txt color={c.ink} style={{ textAlign: 'center', fontSize: 16, lineHeight: 28 }}>{owed ? `رقم الطلب ${id}. فاضل تحوّلي ${money(o.total)} ${PAY_NAME[o.pay_method]}، والرقم في الصفحة الجاية.` : `رقم الطلب ${id}. هنكلمك${o ? ` على ${o.phone}` : ''} نأكّد معاكي قبل الشحن.`}</Txt>
        </View>
        <Button title={owed ? 'كمّلي الدفع' : 'تابعي طلبك'} disabled={leaving} style={wide ? { alignSelf: 'center', width: 340 } : null} onPress={() => setLeaving(true)} />
      </View>
    </Wrap>
  ) : null;
  if (!o) return <View style={{ flex: 1 }}>{gift}<Bar back title={`طلب ${id}`} />{q.isError ? <Failed error={q.error} retry={() => q.refetch()} /> : <Loading />}</View>;

  const reload = () => { q.refetch(); qc.invalidateQueries({ queryKey: ['orders'] }); };
  const run = async (f: () => Promise<unknown>, done: string) => {
    setBusy(true);
    try { await f(); notify(done); setItem(null); } catch (e) { notifyError(e); }
    setBusy(false); reload();
  };
  const cancel = async () => {
    if (await confirm({ title: 'تلغي الطلب؟', text: 'القطع هترجع للمتجر وممكن حد تاني ياخدها.', yes: 'الغي الطلب', danger: true })) run(() => call('cancel_my_order', { p_order: o.id }), 'الطلب اتلغى');
  };
  const leftOf = (i: OrderItem) => i.qty - o.shop_returns.filter((r) => r.item_id === i.id && r.status !== 'rejected').reduce((n, r) => n + r.qty, 0);
  const canReturn = o.status === 'delivered' && Date.now() < new Date(o.delivered_at!).getTime() + (settings?.return_days ?? 14) * 86_400_000;

  return (
    <Room>
      <Bar back title={`طلب ${o.id}`} />
      <Page>
        <Card style={{ gap: 14 }}>
          <View>
            <Txt v="title">{fresh && o.status === 'new' ? 'طلبك وصلنا' : { new: 'استلمنا طلبك', confirmed: 'بنجهّز طلبك', shipped: 'طلبك مع المندوب', delivered: 'طلبك وصل', cancelled: 'الطلب اتلغى', returned: 'الطلب رجع للمتجر' }[o.status]}</Txt>
            <Txt color={c.muted}>{fresh && o.status === 'new' ? `هنكلمك على ${o.phone} نأكّد معاكي قبل الشحن.` : `اتعمل ${dayTime(o.created_at)}`}</Txt>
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
                  <Txt v="small">{[i.color, i.size, `\u200f${i.qty} × ${num(i.unit_price)}`].filter(Boolean).join('، ')}</Txt>
                  {back.map((r) => <Tag key={r.id} title={`مرتجع ${r.qty}: ${RETURN_NAME[r.status]}`} tone={r.status === 'approved' ? 'green' : r.status === 'rejected' ? 'rose' : 'gold'} />)}
                  {canReturn && leftOf(i) > 0 ? <Button kind="plain" title="اطلبي استرجاع" style={{ alignSelf: 'flex-start', minHeight: 40, paddingHorizontal: 0, paddingVertical: 4 }} onPress={() => { setItem(i); setQty(1); setReason(''); }} /> : null}
                </View>
              </View>
            );
          })}
        </Card>
        <Card>
          <Line label="القطع" value={num(o.subtotal)} />
          {o.discount ? <Line label={`خصم ${o.coupon_code ?? ''}`} value={num(-o.discount)} color={c.green} /> : null}
          <Line label="الشحن" value={o.shipping_fee ? num(o.shipping_fee) : 'مجاني'} />
          <Line strong label={o.pay_method && o.pay_method !== 'cash' ? (o.cash_received_at ? 'الإجمالي، والتحويل وصلنا' : `الإجمالي، ${PAY_NAME[o.pay_method]}`) : 'الإجمالي عند الاستلام'} value={money(o.total)} />
        </Card>
        <Card><Txt v="strong">{o.customer_name}</Txt><Txt>{o.zone_name}، {o.address}</Txt><Txt>{o.phone}</Txt></Card>
        {settings?.whatsapp ? <Button kind="outline" icon={MessageCircle} title="كلّمينا على واتساب" onPress={() => Linking.openURL(waLink(settings.whatsapp, `بخصوص طلب ${o.id}`)).catch(notifyError)} /> : null}
        {o.status === 'new' && !o.cash_received_at ? <Button kind="danger" title="الغي الطلب" busy={busy} onPress={cancel} /> : null}
      </Page>
      <Sheet open={!!item} onClose={() => setItem(null)} title="طلب استرجاع">
        <Txt>{item?.name}</Txt>
        {item && leftOf(item) > 1 ? <Stepper value={qty} max={leftOf(item)} onChange={setQty} /> : null}
        <Txt v="strong">إيه السبب؟</Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{REASONS.map((r) => <Chip key={r} title={r} on={r === reason} onPress={() => setReason(r)} />)}</View>
        <Button title="ابعتي الطلب" busy={busy} disabled={!reason} onPress={() => run(() => call('request_return', { p_item: item!.id, p_qty: qty, p_reason: reason }), 'طلب الاسترجاع اتبعت')} />
      </Sheet>
      {gift}
    </Room>
  );
}
