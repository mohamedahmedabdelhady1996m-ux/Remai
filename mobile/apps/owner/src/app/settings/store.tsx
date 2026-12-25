import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Bar, Button, Card, Failed, Field, Loading, Page, Toggle, Txt, ask, latinDigits, notify, supabase, toNumber, type Settings, tr, english, withEnglish } from '@remai/core';
import { useAction, useSettings } from '../../lib/data';

export default function StoreSettings() {
  const q = useSettings();
  return <View style={{ flex: 1 }}><Bar back title={tr('إعدادات المتجر', 'Store settings')} />{q.data ? <Form s={q.data} /> : q.isError ? <Failed error={q.error} retry={() => q.refetch()} /> : <Loading />}</View>;
}
function Form({ s }: { s: Settings }) {
  const { busy, run } = useAction();
  const [open, setOpen] = useState(s.is_open);
  const [f, setF] = useState({ whatsapp: s.whatsapp, note: english(s.announcement).ar, noteEn: english(s.announcement).name, free: s.free_shipping_over ? String(s.free_shipping_over) : '', days: String(s.return_days), low: String(s.low_stock_at), insta: s.instapay ?? '', instaName: s.instapay_name ?? '', voda: s.vodafone_cash ?? '' });
  const set = (k: keyof typeof f) => (v: string) => setF((x) => ({ ...x, [k]: v }));
  const save = async () => {
    const wa = latinDigits(f.whatsapp).replace(/\D/g, '');
    const free = f.free.trim() ? toNumber(f.free) : null;
    const days = toNumber(f.days); const low = toNumber(f.low);
    if (wa && !/^(20)?0?1[0125]\d{8}$/.test(wa)) return notify(tr('رقم الواتساب مش مظبوط.', 'The WhatsApp number is not right.'), true);
    const voda = latinDigits(f.voda).replace(/\D/g, '');
    if (voda && !/^01\d{9}$/.test(voda)) return notify(tr('رقم فودافون كاش لازم يكون 11 رقم.', 'The Vodafone Cash number must be 11 digits.'), true);
    if (f.free.trim() && !free) return notify(tr('حد الشحن المجاني لازم يكون رقم أكبر من صفر.', 'The free shipping amount must be a number above zero.'), true);
    if (days === null || !Number.isInteger(days) || days > 90) return notify(tr('مدة المرتجع من 0 لـ 90 يوم.', 'Returns can be from 0 to 90 days.'), true);
    if (low === null || !Number.isInteger(low)) return notify(tr('حد التنبيه لازم يكون رقم صحيح.', 'The alert level must be a whole number.'), true);
    if (await run(() => ask(supabase.from('store_settings').update({ is_open: open, whatsapp: wa, announcement: withEnglish(f.note, f.noteEn, ''), free_shipping_over: free, return_days: days, low_stock_at: low, instapay: latinDigits(f.insta).trim(), instapay_name: f.instaName.trim(), vodafone_cash: voda }).eq('id', true)), tr('الإعدادات اتحفظت', 'Settings saved'))) router.back();
  };
  return (
    <Page footer={<Button title={tr('احفظ الإعدادات', 'Save settings')} busy={busy} onPress={save} />}>
      <Card><Toggle label={tr('المتجر بيستقبل طلبات', 'The store takes orders')} hint={tr('لو قفلته العملاء هيتفرجوا بس من غير ما يطلبوا.', 'When off, customers can look but not order.')} value={open} onChange={setOpen} /></Card>
      <Card style={{ gap: 14 }}>
        <Txt v="heading">{tr('أرقام التحويل', 'Transfer numbers')}</Txt>
        <Field label={tr('إنستا باي', 'InstaPay')} value={f.insta} onChangeText={set('insta')} autoCapitalize="none" autoCorrect={false} maxLength={60} hint={tr('رقم الموبايل أو العنوان. سيبه فاضي لو مش عايز الطريقة دي تظهر.', 'Mobile number or address. Leave empty to hide this way to pay.')} />
        <Field label={tr('الاسم اللي بيظهر في إنستا باي', 'Name shown in InstaPay')} value={f.instaName} onChangeText={set('instaName')} maxLength={80} hint={tr('علشان العميلة تتأكد إنها بتحوّل للحساب الصح.', 'So the customer knows it is the right account.')} />
        <Field label={tr('فودافون كاش', 'Vodafone Cash')} value={f.voda} onChangeText={set('voda')} keyboardType="phone-pad" maxLength={16} />
      </Card>
      <Card style={{ gap: 14 }}>
        <Field label={tr('واتساب المتجر', 'Store WhatsApp')} value={f.whatsapp} onChangeText={set('whatsapp')} keyboardType="phone-pad" />
        <Field label={tr('إعلان في الصفحة الرئيسية (اختياري)', 'Home page notice (optional)')} value={f.note} onChangeText={set('note')} maxLength={120} />
        <Field label={tr('نفس الإعلان بالإنجليزي (اختياري)', 'The same notice in English (optional)')} value={f.noteEn} onChangeText={set('noteEn')} maxLength={120} />
        <Field label={tr('شحن مجاني للطلبات من (اختياري)', 'Free shipping on orders from (optional)')} value={f.free} onChangeText={set('free')} keyboardType="decimal-pad" hint={tr('سيبه فاضي لو مفيش شحن مجاني.', 'Leave empty for no free shipping.')} />
        <Field label={tr('المرتجع خلال كام يوم', 'Days allowed for returns')} value={f.days} onChangeText={set('days')} keyboardType="number-pad" />
        <Field label={tr('نبّهني لما المقاس يوصل لكام قطعة', 'Alert me when a size is down to')} value={f.low} onChangeText={set('low')} keyboardType="number-pad" />
      </Card>
    </Page>
  );
}
