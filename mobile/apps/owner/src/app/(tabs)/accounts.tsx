import { useState } from 'react';
import { Pressable, RefreshControl, View } from 'react-native';
import { router } from 'expo-router';
import { Trash2 } from '@remai/core/src/icons';
import { Bar, Button, Card, Chip, ChipRow, Failed, Field, IconButton, Line, Loading, Page, Sheet, Txt, ask, c, call, confirm, day, dayTime, money, num, supabase, toNumber, tr, SEP, say, Onward } from '@remai/core';
import { ProfitCard } from '../../components/books';
import { useAction, useCashEntries, useClosings, useIsOwner, useOpenPeriod, useReport, type CashEntry } from '../../lib/data';

type Kind = CashEntry['kind'];
const KIND: Record<Kind, { name: string; hint: string; cats: string[] }> = {
  expense: { name: tr('مصروف', 'Expense'), hint: tr('بيتخصم من الخزنة ومن الربح.', 'Comes out of the cash and out of profit.'), cats: ['شركة الشحن', 'تغليف', 'إعلانات', 'مرتبات', 'إيجار', 'مصاريف تانية'] },
  withdrawal: { name: tr('مسحوبات شخصية', 'Personal withdrawals'), hint: tr('بيتخصم من الخزنة بس، ومش بيأثر على الربح.', 'Comes out of the cash only. Profit does not change.'), cats: [] },
  deposit: { name: tr('إيداع في الخزنة', 'Cash deposit'), hint: tr('فلوس حطيتها من عندك، ومش محسوبة ربح.', 'Money you put in yourself. It does not count as profit.'), cats: [] },
};
const month = (back: number) => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth() - back, 1).toISOString(); };

export default function Accounts() { return useIsOwner() ? <Books /> : <Bar title={tr('الحسابات', 'Accounts')} />; }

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
    if (await run(() => ask(supabase.from('cash_entries').insert({ kind: add, amount, category: form.category, note: form.note.trim(), created_by: data.session!.user.id })), tr('اتسجّل', 'Saved'))) setAdd(null);
  };
  const removeEntry = async (e: CashEntry) => {
    if (await confirm({ title: tr(`تمسح ${KIND[e.kind].name} ${money(e.amount)}؟`, `Delete ${KIND[e.kind].name} ${money(e.amount)}?`), yes: tr('امسحه', 'Delete'), danger: true })) run(() => ask(supabase.from('cash_entries').delete().eq('id', e.id)), tr('اتمسح', 'Deleted'));
  };
  const close = async () => {
    if (await run(() => call('close_accounts', { p_counted: count, p_note: note }), tr('الحساب اتقفل', 'Accounts closed'))) { setClosing(false); setCounted(''); setNote(''); }
  };

  return (
    <View style={{ flex: 1 }}>
      <Bar title={tr('الحسابات', 'Accounts')} />
      <Page refresh={<RefreshControl refreshing={open.isRefetching} onRefresh={() => void open.refetch()} tintColor={c.gold} />}>
        <View style={{ marginHorizontal: -16 }}><ChipRow>
          <Chip title={tr('من آخر قفلة', 'Since last closing')} on={span === 'open'} onPress={() => setSpan('open')} /><Chip title={tr('الشهر ده', 'This month')} on={span === 'month'} onPress={() => setSpan('month')} /><Chip title={tr('الشهر اللي فات', 'Last month')} on={span === 'last'} onPress={() => setSpan('last')} />
        </ChipRow></View>
        {span !== 'open' ? report.data ? <ProfitCard b={report.data} title={span === 'month' ? tr('ربح الشهر ده', 'Profit this month') : tr('ربح الشهر اللي فات', 'Profit last month')} /> : report.isError ? <Failed error={report.error} retry={() => report.refetch()} /> : <Loading />
          : !b ? open.isError ? <Failed error={open.error} retry={() => open.refetch()} /> : <Loading /> : <>
            <ProfitCard b={b} title={b.since ? tr(`الربح من ${day(b.since)}`, `Profit since ${day(b.since)}`) : tr('الربح من البداية', 'Profit since the start')} />
            <Card>
              <Txt v="heading">{tr('الخزنة', 'Cash')}</Txt>
              <Txt v="number" color={b.expected_cash < 0 ? c.rose : c.ink}>{money(b.expected_cash)}</Txt>
              <Line label={tr('رصيد أول الفترة', 'Opening balance')} value={num(b.opening_cash)} />
              <Line label={tr('فلوس طلبات وصلت', 'Received from orders')} value={num(b.cash_sales)} />
              {b.deposits ? <Line label={tr('إيداعات', 'Deposits')} value={num(b.deposits)} /> : null}
              {b.refunds ? <Line label={tr('مرتجعات اتدفعت', 'Refunds paid')} value={num(-b.refunds)} /> : null}
              <Line label={tr('مصاريف', 'Expenses')} value={num(-b.expenses)} />
              {b.withdrawals ? <Line label={tr('مسحوبات شخصية', 'Personal withdrawals')} value={num(-b.withdrawals)} /> : null}
              <Pressable accessibilityRole="link" onPress={() => router.push('/courier')} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: c.goldTint, borderRadius: 12, padding: 12, marginTop: 4 }}>
                <Txt style={{ flex: 1 }}>{tr('لسه مع المندوب', 'Still with the courier')}</Txt><Txt v="strong">{money(b.with_courier)}</Txt><Onward size={18} color={c.goldInk} />
              </Pressable>
            </Card>
            <View style={{ gap: 10 }}>
              <Button title={tr('اقفل الحساب', 'Close the accounts')} onPress={() => setClosing(true)} />
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Button kind="outline" title={tr('سجّل مصروف', 'Add expense')} style={{ flex: 1, paddingHorizontal: 8 }} onPress={() => { setForm({ amount: '', category: '', note: '' }); setAdd('expense'); }} />
                <Button kind="outline" title={tr('سحب أو إيداع', 'Cash in or out')} style={{ flex: 1, paddingHorizontal: 8 }} onPress={() => { setForm({ amount: '', category: '', note: '' }); setAdd('withdrawal'); }} />
              </View>
            </View>
            {entries.data?.length ? (
              <Card><Txt v="heading">{tr('حركات الفترة', 'Entries this period')}</Txt>
                {entries.data.map((e) => (
                  <View key={e.id} style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <View style={{ flex: 1 }}><Txt>{say(e.category) || KIND[e.kind].name}{e.note ? SEP + e.note : ''}</Txt><Txt v="small">{dayTime(e.at)}</Txt></View>
                    <Txt v="strong">{num(e.kind === 'deposit' ? e.amount : -e.amount)}</Txt>
                    <IconButton icon={Trash2} label={tr('امسح الحركة', 'Delete entry')} size={18} color={c.muted} onPress={() => removeEntry(e)} />
                  </View>
                ))}
              </Card>
            ) : null}
            {closings.data?.length ? (
              <Card style={{ gap: 4 }}><Txt v="heading">{tr('القفلات السابقة', 'Past closings')}</Txt>
                {closings.data.map((x) => (
                  <Pressable key={x.id} accessibilityRole="link" onPress={() => router.push(`/closing/${x.id}`)} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 56, gap: 8 }}>
                    <View style={{ flex: 1 }}><Txt>{dayTime(x.period_end)}</Txt><Txt v="small" color={x.difference < 0 ? c.rose : c.muted}>{x.difference === 0 ? tr('الخزنة مظبوطة', 'Cash matches') : x.difference < 0 ? tr(`عجز ${money(-x.difference)}`, `Short by ${money(-x.difference)}`) : tr(`زيادة ${money(x.difference)}`, `Over by ${money(x.difference)}`)}</Txt></View>
                    <Txt v="strong">{money(x.report.profit)}</Txt><Onward size={18} color={c.muted} />
                  </Pressable>
                ))}
              </Card>
            ) : null}
          </>}
      </Page>

      <Sheet open={!!add} onClose={() => setAdd(null)} title={add === 'expense' ? tr('مصروف جديد', 'New expense') : tr('سحب أو إيداع', 'Cash in or out')}>
        {add && add !== 'expense' ? <View style={{ flexDirection: 'row', gap: 8 }}><Chip title={tr('سحب', 'Withdraw')} on={add === 'withdrawal'} onPress={() => setAdd('withdrawal')} /><Chip title={tr('إيداع', 'Deposit')} on={add === 'deposit'} onPress={() => setAdd('deposit')} /></View> : null}
        {add ? <Txt color={c.muted}>{KIND[add].hint}</Txt> : null}
        <Field label={tr('المبلغ', 'Amount')} value={form.amount} onChangeText={(v) => setForm({ ...form, amount: v })} keyboardType="decimal-pad" />
        {add === 'expense' ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{KIND.expense.cats.map((x) => <Chip key={x} title={say(x)} on={x === form.category} onPress={() => setForm({ ...form, category: x })} />)}</View> : null}
        <Field label={tr('ملاحظة (اختياري)', 'Note (optional)')} value={form.note} onChangeText={(v) => setForm({ ...form, note: v })} maxLength={300} />
        <Button title={tr('سجّل', 'Save')} busy={busy} disabled={!amount || (add === 'expense' && !form.category)} onPress={saveEntry} />
      </Sheet>

      <Sheet open={closing} onClose={() => setClosing(false)} title={tr('قفل الحساب', 'Close the accounts')}>
        {b ? <>
          <Txt color={c.muted}>{tr('عدّ الفلوس اللي معاك فعلاً واكتبها. بعد القفل مفيش حاجة في الفترة دي هتتغيّر، والفترة الجديدة هتبدأ بالمبلغ اللي عدّيته.', 'Count the cash you really have and enter it. After closing, nothing in this period can change, and the next period starts with the amount you counted.')}</Txt>
          <Line label={tr('المفروض في الخزنة', 'Cash expected')} value={money(b.expected_cash)} strong />
          {b.with_courier ? <Txt v="small">{tr(`ومعاهم ${money(b.with_courier)} لسه مع المندوب، هتدخل في الفترة الجاية لما تستلمها.`, `Another ${money(b.with_courier)} is still with the courier. It goes into the next period when you receive it.`)}</Txt> : null}
          <Field label={tr('الفلوس اللي معاك', 'Cash you have')} value={counted} onChangeText={setCounted} keyboardType="decimal-pad" />
          {diff !== null ? <Txt v="strong" color={diff < 0 ? c.rose : c.green}>{diff === 0 ? tr('مظبوط بالظبط', 'Matches exactly') : diff < 0 ? tr(`فيه عجز ${money(-diff)}`, `Short by ${money(-diff)}`) : tr(`فيه زيادة ${money(diff)}`, `Over by ${money(diff)}`)}</Txt> : null}
          <Field label={tr('ملاحظة (اختياري)', 'Note (optional)')} value={note} onChangeText={setNote} maxLength={300} />
          <Button title={tr('اقفل الحساب', 'Close the accounts')} busy={busy} disabled={count === null} onPress={close} />
        </> : null}
      </Sheet>
    </View>
  );
}
