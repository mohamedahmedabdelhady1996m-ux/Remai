import { useState } from 'react';
import { View } from 'react-native';
import { TicketPercent } from '@remai/core/src/icons';
import { Bar, Button, Card, Chip, Empty, Failed, Field, Loading, Page, Sheet, Toggle, ask, latinDigits, money, supabase, toNumber } from '@remai/core';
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
    if (await run(() => ask(supabase.from('coupons').insert({ code, kind, value, min_subtotal: opt(f.min) ?? 0, max_uses: opt(f.max) ?? null, ends_at: days ? new Date(Date.now() + days * 86_400_000).toISOString() : null })), 'الكود اتضاف')) { setOpen(false); setF({ code: '', value: '', min: '', max: '', days: '' }); }
  };
  return (
    <View style={{ flex: 1 }}>
      <Bar back title="أكواد الخصم" />
      <Page footer={<Button title="كود جديد" onPress={() => setOpen(true)} />}>
        {q.isError ? <Failed error={q.error} retry={() => q.refetch()} /> : !q.data ? <Loading /> : !q.data.length ? <Empty icon={TicketPercent} title="مفيش أكواد خصم" text="اعمل كود وابعته للعملاء، ويكتبوه وهم بيأكّدوا الطلب." />
          : q.data.map((x) => (
            <Card key={x.code}><Toggle label={x.code} value={x.active} onChange={(v) => run(() => ask(supabase.from('coupons').update({ active: v }).eq('code', x.code)), v ? 'الكود اشتغل' : 'الكود اتوقف')}
              hint={[x.kind === 'percent' ? `خصم ${x.value}%` : `خصم ${money(x.value)}`, x.min_subtotal ? `من ${money(x.min_subtotal)}` : '', `استخدم ${x.used}${x.max_uses ? ` من ${x.max_uses}` : ''} مرة`, x.ends_at && new Date(x.ends_at).getTime() < Date.now() ? 'انتهى' : ''].filter(Boolean).join('، ')} /></Card>
          ))}
      </Page>
      <Sheet open={open} onClose={() => setOpen(false)} title="كود جديد">
        <Field label="الكود" value={f.code} onChangeText={set('code')} autoCapitalize="characters" autoCorrect={false} maxLength={24} hint="3 حروف أو أرقام على الأقل، من غير مسافات." />
        <View style={{ flexDirection: 'row', gap: 8 }}><Chip title="نسبة %" on={kind === 'percent'} onPress={() => setKind('percent')} /><Chip title="مبلغ ثابت" on={kind === 'fixed'} onPress={() => setKind('fixed')} /></View>
        <Field label={kind === 'percent' ? 'الخصم كام في المية' : 'الخصم كام جنيه'} value={f.value} onChangeText={set('value')} keyboardType="decimal-pad" />
        <Field label="أقل قيمة للطلب (اختياري)" value={f.min} onChangeText={set('min')} keyboardType="decimal-pad" />
        <Field label="أقصى عدد استخدامات (اختياري)" value={f.max} onChangeText={set('max')} keyboardType="number-pad" />
        <Field label="ينتهي بعد كام يوم (اختياري)" value={f.days} onChangeText={set('days')} keyboardType="number-pad" />
        <Button title="ضيف الكود" busy={busy} disabled={!ok} onPress={save} />
      </Sheet>
    </View>
  );
}
