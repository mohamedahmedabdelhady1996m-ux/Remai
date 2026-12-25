import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Bar, Button, Card, Failed, Field, Loading, Page, Toggle, Txt, ask, latinDigits, notify, supabase, toNumber, type Settings } from '@remai/core';
import { useAction, useSettings } from '../../lib/data';

export default function StoreSettings() {
  const q = useSettings();
  return <View style={{ flex: 1 }}><Bar back title="إعدادات المتجر" />{q.data ? <Form s={q.data} /> : q.isError ? <Failed error={q.error} retry={() => q.refetch()} /> : <Loading />}</View>;
}
function Form({ s }: { s: Settings }) {
  const { busy, run } = useAction();
  const [open, setOpen] = useState(s.is_open);
  const [f, setF] = useState({ whatsapp: s.whatsapp, note: s.announcement, free: s.free_shipping_over ? String(s.free_shipping_over) : '', days: String(s.return_days), low: String(s.low_stock_at), insta: s.instapay ?? '', instaName: s.instapay_name ?? '', voda: s.vodafone_cash ?? '' });
  const set = (k: keyof typeof f) => (v: string) => setF((x) => ({ ...x, [k]: v }));
  const save = async () => {
    const wa = latinDigits(f.whatsapp).replace(/\D/g, '');
    const free = f.free.trim() ? toNumber(f.free) : null;
    const days = toNumber(f.days); const low = toNumber(f.low);
    if (wa && !/^(20)?0?1[0125]\d{8}$/.test(wa)) return notify('رقم الواتساب مش مظبوط.', true);
    const voda = latinDigits(f.voda).replace(/\D/g, '');
    if (voda && !/^01\d{9}$/.test(voda)) return notify('رقم فودافون كاش لازم يكون 11 رقم.', true);
    if (f.free.trim() && !free) return notify('حد الشحن المجاني لازم يكون رقم أكبر من صفر.', true);
    if (days === null || !Number.isInteger(days) || days > 90) return notify('مدة المرتجع من 0 لـ 90 يوم.', true);
    if (low === null || !Number.isInteger(low)) return notify('حد التنبيه لازم يكون رقم صحيح.', true);
    if (await run(() => ask(supabase.from('store_settings').update({ is_open: open, whatsapp: wa, announcement: f.note.trim(), free_shipping_over: free, return_days: days, low_stock_at: low, instapay: latinDigits(f.insta).trim(), instapay_name: f.instaName.trim(), vodafone_cash: voda }).eq('id', true)), 'الإعدادات اتحفظت')) router.back();
  };
  return (
    <Page footer={<Button title="احفظ الإعدادات" busy={busy} onPress={save} />}>
      <Card><Toggle label="المتجر بيستقبل طلبات" hint="لو قفلته العملاء هيتفرجوا بس من غير ما يطلبوا." value={open} onChange={setOpen} /></Card>
      <Card style={{ gap: 14 }}>
        <Txt v="heading">أرقام التحويل</Txt>
        <Field label="إنستا باي" value={f.insta} onChangeText={set('insta')} autoCapitalize="none" autoCorrect={false} maxLength={60} hint="رقم الموبايل أو العنوان. سيبه فاضي لو مش عايز الطريقة دي تظهر." />
        <Field label="الاسم اللي بيظهر في إنستا باي" value={f.instaName} onChangeText={set('instaName')} maxLength={80} hint="علشان العميلة تتأكد إنها بتحوّل للحساب الصح." />
        <Field label="فودافون كاش" value={f.voda} onChangeText={set('voda')} keyboardType="phone-pad" maxLength={16} />
      </Card>
      <Card style={{ gap: 14 }}>
        <Field label="واتساب المتجر" value={f.whatsapp} onChangeText={set('whatsapp')} keyboardType="phone-pad" />
        <Field label="إعلان في الصفحة الرئيسية (اختياري)" value={f.note} onChangeText={set('note')} maxLength={120} />
        <Field label="شحن مجاني للطلبات من (اختياري)" value={f.free} onChangeText={set('free')} keyboardType="decimal-pad" hint="سيبه فاضي لو مفيش شحن مجاني." />
        <Field label="المرتجع خلال كام يوم" value={f.days} onChangeText={set('days')} keyboardType="number-pad" />
        <Field label="نبّهني لما المقاس يوصل لكام قطعة" value={f.low} onChangeText={set('low')} keyboardType="number-pad" />
      </Card>
    </Page>
  );
}
