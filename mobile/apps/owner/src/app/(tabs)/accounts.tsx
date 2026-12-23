import { useState } from 'react';
import { Pressable, RefreshControl, View } from 'react-native';
import { router } from 'expo-router';
import { ChevronLeft, Trash2 } from '@remai/core/src/icons';
import { Bar, Button, Card, Chip, ChipRow, Failed, Field, IconButton, Line, Loading, Page, Sheet, Txt, ask, c, call, confirm, day, dayTime, money, num, supabase, toNumber } from '@remai/core';
import { ProfitCard } from '../../components/books';
import { useAction, useCashEntries, useClosings, useIsOwner, useOpenPeriod, useReport, type CashEntry } from '../../lib/data';

type Kind = CashEntry['kind'];
const KIND: Record<Kind, { name: string; hint: string; cats: string[] }> = {
  expense: { name: 'مصروف', hint: 'بيتخصم من الخزنة ومن الربح.', cats: ['شركة الشحن', 'تغليف', 'إعلانات', 'مرتبات', 'إيجار', 'مصاريف تانية'] },
  withdrawal: { name: 'مسحوبات شخصية', hint: 'بيتخصم من الخزنة بس، ومش بيأثر على الربح.', cats: [] },
  deposit: { name: 'إيداع في الخزنة', hint: 'فلوس حطيتها من عندك، ومش محسوبة ربح.', cats: [] },
};
const month = (back: number) => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth() - back, 1).toISOString(); };

export default function Accounts() { return useIsOwner() ? <Books /> : <Bar title="الحسابات" />; }

function Books() {
  const [span, setSpan] = useState<'open' | 'month' | 'last'>('open');
  const open = useOpenPeriod();
  const report = useReport(span === 'last' ? month(1) : month(0), span === 'last' ? month(0) : month(-1), span !== 'open');
  const closings = useClosings();
  const b = open.data;
  const entries = useCashEntries(b ? b.since : undefined);
  const { busy, run } = useAction();
  const [add, setAdd] = useState<Kind | null>(null);
  const [form, setForm] = useState({ amount: '', category: '', note: '' });
  const [closing, setClosing] = useState(false);
  const [counted, setCounted] = useState('');
  const [note, setNote] = useState('');
  const amount = toNumber(form.amount);
  const count = toNumber(counted);
  const diff = count === null || !b ? null : Math.round((count - b.expected_cash) * 100) / 100;

  const saveEntry = async () => {
    const { data } = await supabase.auth.getSession();
    if (await run(() => ask(supabase.from('cash_entries').insert({ kind: add, amount, category: form.category, note: form.note.trim(), created_by: data.session!.user.id })), 'اتسجّل')) setAdd(null);
  };
  const removeEntry = async (e: CashEntry) => {
    if (await confirm({ title: `تمسح ${KIND[e.kind].name} ${money(e.amount)}؟`, yes: 'امسحه', danger: true })) run(() => ask(supabase.from('cash_entries').delete().eq('id', e.id)), 'اتمسح');
  };
  const close = async () => {
    if (await run(() => call('close_accounts', { p_counted: count, p_note: note }), 'الحساب اتقفل')) { setClosing(false); setCounted(''); setNote(''); }
  };

  return (
    <View style={{ flex: 1 }}>
      <Bar title="الحسابات" />
      <Page refresh={<RefreshControl refreshing={open.isRefetching} onRefresh={() => void open.refetch()} tintColor={c.gold} />}>
        <View style={{ marginHorizontal: -16 }}><ChipRow>
          <Chip title="من آخر قفلة" on={span === 'open'} onPress={() => setSpan('open')} /><Chip title="الشهر ده" on={span === 'month'} onPress={() => setSpan('month')} /><Chip title="الشهر اللي فات" on={span === 'last'} onPress={() => setSpan('last')} />
        </ChipRow></View>
        {span !== 'open' ? report.data ? <ProfitCard b={report.data} title={span === 'month' ? 'ربح الشهر ده' : 'ربح الشهر اللي فات'} /> : report.isError ? <Failed error={report.error} retry={() => report.refetch()} /> : <Loading />
          : !b ? open.isError ? <Failed error={open.error} retry={() => open.refetch()} /> : <Loading /> : <>
            <ProfitCard b={b} title={b.since ? `الربح من ${day(b.since)}` : 'الربح من البداية'} />
            <Card>
              <Txt v="heading">الخزنة</Txt>
              <Txt v="number" color={b.expected_cash < 0 ? c.rose : c.ink}>{money(b.expected_cash)}</Txt>
              <Line label="رصيد أول الفترة" value={num(b.opening_cash)} />
              <Line label="فلوس طلبات وصلت" value={num(b.cash_sales)} />
              {b.deposits ? <Line label="إيداعات" value={num(b.deposits)} /> : null}
              {b.refunds ? <Line label="مرتجعات اتدفعت" value={num(-b.refunds)} /> : null}
              <Line label="مصاريف" value={num(-b.expenses)} />
              {b.withdrawals ? <Line label="مسحوبات شخصية" value={num(-b.withdrawals)} /> : null}
              <Pressable accessibilityRole="link" onPress={() => router.push('/courier')} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: c.goldTint, borderRadius: 12, padding: 12, marginTop: 4 }}>
                <Txt style={{ flex: 1 }}>لسه مع المندوب</Txt><Txt v="strong">{money(b.with_courier)}</Txt><ChevronLeft size={18} color={c.goldInk} />
              </Pressable>
            </Card>
            <View style={{ gap: 10 }}>
              <Button title="اقفل الحساب" onPress={() => setClosing(true)} />
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Button kind="outline" title="سجّل مصروف" style={{ flex: 1, paddingHorizontal: 8 }} onPress={() => { setForm({ amount: '', category: '', note: '' }); setAdd('expense'); }} />
                <Button kind="outline" title="سحب أو إيداع" style={{ flex: 1, paddingHorizontal: 8 }} onPress={() => { setForm({ amount: '', category: '', note: '' }); setAdd('withdrawal'); }} />
              </View>
            </View>
            {entries.data?.length ? (
              <Card><Txt v="heading">حركات الفترة</Txt>
                {entries.data.map((e) => (
                  <View key={e.id} style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <View style={{ flex: 1 }}><Txt>{e.category || KIND[e.kind].name}{e.note ? `، ${e.note}` : ''}</Txt><Txt v="small">{dayTime(e.at)}</Txt></View>
                    <Txt v="strong">{num(e.kind === 'deposit' ? e.amount : -e.amount)}</Txt>
                    <IconButton icon={Trash2} label="امسح الحركة" size={18} color={c.muted} onPress={() => removeEntry(e)} />
                  </View>
                ))}
              </Card>
            ) : null}
            {closings.data?.length ? (
              <Card style={{ gap: 4 }}><Txt v="heading">القفلات السابقة</Txt>
                {closings.data.map((x) => (
                  <Pressable key={x.id} accessibilityRole="link" onPress={() => router.push(`/closing/${x.id}`)} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 56, gap: 8 }}>
                    <View style={{ flex: 1 }}><Txt>{dayTime(x.period_end)}</Txt><Txt v="small" color={x.difference < 0 ? c.rose : c.muted}>{x.difference === 0 ? 'الخزنة مظبوطة' : x.difference < 0 ? `عجز ${money(-x.difference)}` : `زيادة ${money(x.difference)}`}</Txt></View>
                    <Txt v="strong">{money(x.report.profit)}</Txt><ChevronLeft size={18} color={c.muted} />
                  </Pressable>
                ))}
              </Card>
            ) : null}
          </>}
      </Page>

      <Sheet open={!!add} onClose={() => setAdd(null)} title={add === 'expense' ? 'مصروف جديد' : 'سحب أو إيداع'}>
        {add && add !== 'expense' ? <View style={{ flexDirection: 'row', gap: 8 }}><Chip title="سحب" on={add === 'withdrawal'} onPress={() => setAdd('withdrawal')} /><Chip title="إيداع" on={add === 'deposit'} onPress={() => setAdd('deposit')} /></View> : null}
        {add ? <Txt color={c.muted}>{KIND[add].hint}</Txt> : null}
        <Field label="المبلغ" value={form.amount} onChangeText={(v) => setForm({ ...form, amount: v })} keyboardType="decimal-pad" />
        {add === 'expense' ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{KIND.expense.cats.map((x) => <Chip key={x} title={x} on={x === form.category} onPress={() => setForm({ ...form, category: x })} />)}</View> : null}
        <Field label="ملاحظة (اختياري)" value={form.note} onChangeText={(v) => setForm({ ...form, note: v })} maxLength={300} />
        <Button title="سجّل" busy={busy} disabled={!amount || (add === 'expense' && !form.category)} onPress={saveEntry} />
      </Sheet>

      <Sheet open={closing} onClose={() => setClosing(false)} title="قفل الحساب">
        {b ? <>
          <Txt color={c.muted}>عدّ الفلوس اللي معاك فعلاً واكتبها. بعد القفل مفيش حاجة في الفترة دي هتتغيّر، والفترة الجديدة هتبدأ بالمبلغ اللي عدّيته.</Txt>
          <Line label="المفروض في الخزنة" value={money(b.expected_cash)} strong />
          {b.with_courier ? <Txt v="small">ومعاهم {money(b.with_courier)} لسه مع المندوب، هتدخل في الفترة الجاية لما تستلمها.</Txt> : null}
          <Field label="الفلوس اللي معاك" value={counted} onChangeText={setCounted} keyboardType="decimal-pad" />
          {diff !== null ? <Txt v="strong" color={diff < 0 ? c.rose : c.green}>{diff === 0 ? 'مظبوط بالظبط' : diff < 0 ? `فيه عجز ${money(-diff)}` : `فيه زيادة ${money(diff)}`}</Txt> : null}
          <Field label="ملاحظة (اختياري)" value={note} onChangeText={setNote} maxLength={300} />
          <Button title="اقفل الحساب" busy={busy} disabled={count === null} onPress={close} />
        </> : null}
      </Sheet>
    </View>
  );
}
