import { useState } from 'react';
import { View } from 'react-native';
import { TicketPercent } from '@remai/core/src/icons';
import { Bar, Button, Card, Chip, Empty, Failed, Field, Loading, Page, Sheet, Toggle, ask, latinDigits, money, supabase, toNumber, tr, SEP } from '@remai/core';
import { useAction, useCoupons } from '../../lib/data';

export default function Coupons() {
  const q = useCoupons();
  const { busy, run } = useAction();
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<'percent' | 'fixed'>('percent');
  const [f, setF] = useState({ code: '', value: '', min: '', max: '', days: '' });
  const set = (k: keyof typeof f) => (v: string) => setF((x) => ({ ...x, [k]: v }));
  const code = latinDigits(f.code).trim().toUpperCase();
  const value = toNumber(f.value);
  const opt = (s: string) => (s.trim() ? toNumber(s) : undefined);
  const whole = (n: number | null | undefined) => n === undefined || (n !== null && Number.isInteger(n) && n > 0);
  const ok = /^\S{3,24}$/.test(code) && !!value && (kind === 'fixed' || value <= 100) && opt(f.min) !== null && whole(opt(f.max)) && whole(opt(f.days));
  const save = async () => {
    const days = opt(f.days);
    if (await run(() => ask(supabase.from('coupons').insert({ code, kind, value, min_subtotal: opt(f.min) ?? 0, max_uses: opt(f.max) ?? null, ends_at: days ? new Date(Date.now() + days * 86_400_000).toISOString() : null })), tr('الكود اتضاف', 'Code added'))) { setOpen(false); setF({ code: '', value: '', min: '', max: '', days: '' }); }
  };
  return (
    <View style={{ flex: 1 }}>
      <Bar back title={tr('أكواد الخصم', 'Discount codes')} />
      <Page footer={<Button title={tr('كود جديد', 'New code')} onPress={() => setOpen(true)} />}>
        {q.isError ? <Failed error={q.error} retry={() => q.refetch()} /> : !q.data ? <Loading /> : !q.data.length ? <Empty icon={TicketPercent} title={tr('مفيش أكواد خصم', 'No discount codes')} text={tr('اعمل كود وابعته للعملاء، ويكتبوه وهم بيأكّدوا الطلب.', 'Make a code and send it to customers. They enter it at checkout.')} />
          : q.data.map((x) => (
            <Card key={x.code}><Toggle label={x.code} value={x.active} onChange={(v) => run(() => ask(supabase.from('coupons').update({ active: v }).eq('code', x.code)), v ? tr('الكود اشتغل', 'Code is on') : tr('الكود اتوقف', 'Code is off'))}
              hint={[x.kind === 'percent' ? tr(`خصم ${x.value}%`, `${x.value}% off`) : tr(`خصم ${money(x.value)}`, `${money(x.value)} off`), x.min_subtotal ? tr(`من ${money(x.min_subtotal)}`, `from ${money(x.min_subtotal)}`) : '', tr(`استخدم ${x.used}${x.max_uses ? ` من ${x.max_uses}` : ''} مرة`, `used ${x.used}${x.max_uses ? ` of ${x.max_uses}` : ''} times`), x.ends_at && new Date(x.ends_at).getTime() < Date.now() ? tr('انتهى', 'expired') : ''].filter(Boolean).join(SEP)} /></Card>
          ))}
      </Page>
      <Sheet open={open} onClose={() => setOpen(false)} title={tr('كود جديد', 'New code')}>
        <Field label={tr('الكود', 'Code')} value={f.code} onChangeText={set('code')} autoCapitalize="characters" autoCorrect={false} maxLength={24} hint={tr('3 حروف أو أرقام على الأقل، من غير مسافات.', 'At least 3 letters or numbers, no spaces.')} />
        <View style={{ flexDirection: 'row', gap: 8 }}><Chip title={tr('نسبة %', 'Percentage')} on={kind === 'percent'} onPress={() => setKind('percent')} /><Chip title={tr('مبلغ ثابت', 'Fixed amount')} on={kind === 'fixed'} onPress={() => setKind('fixed')} /></View>
        <Field label={kind === 'percent' ? tr('الخصم كام في المية', 'Percent off') : tr('الخصم كام جنيه', 'Pounds off')} value={f.value} onChangeText={set('value')} keyboardType="decimal-pad" />
        <Field label={tr('أقل قيمة للطلب (اختياري)', 'Minimum order (optional)')} value={f.min} onChangeText={set('min')} keyboardType="decimal-pad" />
        <Field label={tr('أقصى عدد استخدامات (اختياري)', 'Maximum uses (optional)')} value={f.max} onChangeText={set('max')} keyboardType="number-pad" />
        <Field label={tr('ينتهي بعد كام يوم (اختياري)', 'Expires after how many days (optional)')} value={f.days} onChangeText={set('days')} keyboardType="number-pad" />
        <Button title={tr('ضيف الكود', 'Add the code')} busy={busy} disabled={!ok} onPress={save} />
      </Sheet>
    </View>
  );
}
