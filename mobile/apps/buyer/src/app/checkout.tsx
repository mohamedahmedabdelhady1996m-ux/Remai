import { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Redirect, router } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import * as Crypto from 'expo-crypto';
import { ChevronDown } from '@remai/core/src/icons';
import { Bar, Button, Card, Field, Line, Loading, Page, Photo, Sheet, Txt, c, font, call, errorText, latinDigits, money, notify, notifyError, num, supabase, type Zone } from '@remai/core';
import { useBag } from '../lib/bag';
import { readBag, totals } from '../lib/checkout';
import { ensureUser, orderQuery, useProductsById, useSettings, useZones } from '../lib/data';

export default function Checkout() {
  const qc = useQueryClient();
  const { lines, coupon, setCoupon, clear } = useBag();
  const products = useProductsById(lines.map((l) => l.productId), 'bag');
  const zones = useZones();
  const settings = useSettings();
  const [form, setForm] = useState({ name: '', phone: '', address: '', note: '' });
  const [zoneId, setZoneId] = useState<number>();
  const [pickZone, setPickZone] = useState(false);
  const [code, setCode] = useState(coupon);
  const [discount, setDiscount] = useState(0);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [tried, setTried] = useState(false);
  const placed = useRef(false);
  const requestId = useRef(Crypto.randomUUID()); // the same id on every retry, so an order is never placed twice

  useEffect(() => { // returning customers find their details filled in
    supabase.auth.getSession().then(async ({ data }) => {
      if (!data.session) return;
      const p = await supabase.from('customer_profiles').select('name,phone,zone_id,address').eq('user_id', data.session.user.id).maybeSingle();
      if (p.data) { const d = p.data; setForm((f) => ({ ...f, name: f.name || d.name, phone: f.phone || d.phone, address: f.address || d.address })); setZoneId((z) => z ?? d.zone_id ?? undefined); }
    });
  }, []);

  const bag = readBag(lines, products.data ?? []);
  useEffect(() => { // the discount follows the bag
    if (!coupon || !bag.subtotal) { setDiscount(0); return; }
    let live = true;
    ensureUser().then(() => call<number>('check_coupon', { p_code: coupon, p_subtotal: bag.subtotal }))
      .then((d) => { if (live) { setDiscount(Number(d)); setCouponError(null); } })
      .catch((e) => { if (live) { setDiscount(0); setCouponError(errorText(e)); setCoupon(''); } });
    return () => { live = false; };
  }, [coupon, bag.subtotal, setCoupon]);

  if (!lines.length && !placed.current) return <Redirect href="/bag" />;
  if (!products.data || !zones.data || !settings.data) return <View style={{ flex: 1 }}><Bar back title="إتمام الطلب" /><Loading /></View>;

  const zone = zones.data.find((z) => z.id === zoneId);
  const t = totals(bag.subtotal, discount, zone, settings.data);
  const phone = latinDigits(form.phone).replace(/\D/g, '');
  const bad = {
    name: form.name.trim().length < 2 ? 'اكتبي الاسم.' : null,
    phone: /^01[0125]\d{8}$/.test(phone) ? null : 'رقم مصري من 11 رقم، زي 01012345678.',
    zone: zone ? null : 'اختاري المحافظة.',
    address: form.address.trim().length < 8 ? 'اكتبي الشارع ورقم العمارة والدور.' : null,
  };
  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async () => {
    setTried(true);
    if (Object.values(bad).some(Boolean)) return notify('كمّلي البيانات المتعلّم عليها.', true);
    setBusy(true);
    try {
      await ensureUser();
      const id = await call<number>('place_order', {
        p_request_id: requestId.current, p_items: lines.map((l) => ({ variant_id: l.variantId, qty: l.qty })),
        p_name: form.name, p_phone: phone, p_zone_id: zoneId, p_address: form.address, p_note: form.note,
        p_coupon: coupon, p_expected_total: t.total,
      });
      const { data } = await supabase.auth.getSession();
      await qc.prefetchQuery(orderQuery(id, data.session?.user.id)); // so the box closes over the order, not over a spinner
      placed.current = true;
      clear();
      for (const k of ['orders', 'products', 'product', 'featured']) qc.invalidateQueries({ queryKey: [k] });
      router.dismissAll();
      router.replace({ pathname: '/order/[id]', params: { id: String(id), fresh: '1' } });
    } catch (e) {
      notifyError(e);
      products.refetch(); zones.refetch(); settings.refetch();
      setBusy(false);
    }
  };

  return (
    <View style={{ flex: 1 }}>
      <Bar back title="إتمام الطلب" />
      <Page footer={<>
        <Line strong label={zone ? 'هتدفعي عند الاستلام' : 'الإجمالي قبل الشحن'} value={money(t.total)} />
        <Button title="أكّدي الطلب" style={{ borderRadius: 28 }} busy={busy} disabled={!bag.ok || !settings.data.is_open} onPress={submit} />
        {!settings.data.is_open ? <Txt v="small" color={c.rose}>المتجر مقفول مؤقتاً ومش بيستقبل طلبات.</Txt> : null}
        {!bag.ok ? <Txt v="small" color={c.rose}>فيه قطع محتاجة تعديل في السلة.</Txt> : null}
      </>}>
        <View style={{ backgroundColor: c.box, marginHorizontal: -16, marginTop: -16, paddingHorizontal: 20, paddingBottom: 22, gap: 14 }}>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {bag.rows.slice(0, 4).map((r) => (
              <View key={r.variantId}><Photo path={r.product?.images[0]} small style={{ width: 66, height: 86, borderRadius: 14 }} />
                {r.qty > 1 ? <View style={{ position: 'absolute', top: -5, left: -5, minWidth: 22, height: 22, borderRadius: 11, backgroundColor: c.goldLight, alignItems: 'center', justifyContent: 'center' }}><Txt style={{ fontFamily: font.bold, fontSize: 12, lineHeight: 18 }}>{r.qty}</Txt></View> : null}
              </View>
            ))}
            {bag.rows.length > 4 ? <View style={{ width: 66, height: 86, borderRadius: 14, borderWidth: 1, borderColor: c.gold, alignItems: 'center', justifyContent: 'center' }}><Txt v="strong" color={c.goldLight}>{bag.rows.length - 4}+</Txt></View> : null}
          </View>
          <Txt color="#E9D9D4">مش هتدفعي حاجة دلوقتي. هنكلمك نأكّد، وتدفعي للمندوب لما تستلمي.</Txt>
        </View>
        <Card style={{ gap: 14 }}>
          <Txt v="heading">نوصّلك فين؟</Txt>
          <Field label="الاسم" value={form.name} onChangeText={set('name')} autoComplete="name" maxLength={80} error={tried ? bad.name : null} />
          <Field label="رقم الموبايل" value={form.phone} onChangeText={set('phone')} keyboardType="phone-pad" autoComplete="tel" maxLength={16} error={tried ? bad.phone : null} hint="المندوب هيكلمك عليه." />
          <View style={{ gap: 6 }}>
            <Txt v="small" color={c.ink}>المحافظة</Txt>
            <Pressable accessibilityRole="button" accessibilityLabel={`المحافظة: ${zone?.name ?? 'لسه ما اختارتيش'}`} onPress={() => setPickZone(true)}
              style={{ flexDirection: 'row', alignItems: 'center', minHeight: 50, borderWidth: 1.5, borderColor: tried && bad.zone ? c.rose : c.line, borderRadius: 12, paddingHorizontal: 14 }}>
              <Txt style={{ flex: 1, fontSize: 16 }} color={zone ? c.ink : c.muted}>{zone?.name ?? 'اختاري المحافظة'}</Txt><ChevronDown size={20} color={c.muted} />
            </Pressable>
            {tried && bad.zone ? <Txt v="small" color={c.rose}>{bad.zone}</Txt> : null}
          </View>
          <Field label="العنوان بالتفصيل" value={form.address} onChangeText={set('address')} multiline maxLength={400} error={tried ? bad.address : null} />
          <Field label="ملاحظة للمتجر (اختياري)" value={form.note} onChangeText={set('note')} maxLength={300} />
        </Card>
        <Card>
          <Txt v="heading">كود الخصم</Txt>
          {coupon ? (
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Txt style={{ flex: 1 }} color={c.green}>{coupon}{discount ? `: وفّرتي ${money(discount)}` : ''}</Txt>
              <Button kind="plain" title="شيليه" onPress={() => { setCoupon(''); setCode(''); }} />
            </View>
          ) : (
            <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-end' }}>
              <Field label="الكود" value={code} onChangeText={(v) => { setCode(v); setCouponError(null); }} autoCapitalize="characters" autoCorrect={false} style={{ flex: 1 }} />
              <Button kind="outline" title="طبّقي" disabled={!code.trim()} onPress={() => setCoupon(code.trim().toUpperCase())} />
            </View>
          )}
          {couponError ? <Txt v="small" color={c.rose}>{couponError}</Txt> : null}
        </Card>
        <Card>
          <Txt v="heading">الحساب</Txt>
          {bag.rows.map((r) => <Line key={r.variantId} label={`${r.product?.name ?? 'قطعة'}${r.variant?.size ? `، ${r.variant.size}` : ''} × ${r.qty}`} value={r.problem ? r.problem : num(r.product!.price * r.qty)} color={r.problem ? c.rose : undefined} />)}
          {discount ? <Line label="الخصم" value={num(-discount)} color={c.green} /> : null}
          <Line label="الشحن" value={t.shipping === null ? 'بعد اختيار المحافظة' : t.shipping === 0 ? 'مجاني' : num(t.shipping)} />
        </Card>
      </Page>
      <ZoneSheet open={pickZone} zones={zones.data} free={t.free} onClose={() => setPickZone(false)} onPick={(id) => { setZoneId(id); setPickZone(false); }} />
    </View>
  );
}

function ZoneSheet({ open, zones, free, onClose, onPick }: { open: boolean; zones: Zone[]; free: boolean; onClose: () => void; onPick: (id: number) => void }) {
  return (
    <Sheet open={open} onClose={onClose} title="المحافظة">
      <View>{zones.map((z) => (
        <Pressable key={z.id} accessibilityRole="button" accessibilityLabel={`${z.name}، ${free || z.fee === 0 ? "شحن مجاني" : `شحن ${money(z.fee)}`}`} onPress={() => onPick(z.id)} style={{ minHeight: 50, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderColor: c.line }}>
          <Txt style={{ flex: 1 }}>{z.name}</Txt><Txt v="small">{free || z.fee === 0 ? 'شحن مجاني' : `شحن ${money(z.fee)}`}</Txt>
        </Pressable>
      ))}</View>
    </Sheet>
  );
}
