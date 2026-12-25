import { View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Grow, Txt, c, money, num, satin, useCount, tr, SEP } from '@remai/core';
import type { Books } from '../lib/data';

const SOFT = '#80606A';
/** Profit: the figure, where the money went, then the sum line by line. */
export function ProfitCard({ b, title }: { b: Books; title: string }) {
  const shown = useCount(b.profit);
  const income = b.sales - b.discounts + b.shipping - b.refunds;
  const parts = [
    { key: 'cost', name: tr('بضاعة', 'Goods'), n: b.cost, color: '#2A0B17' },
    { key: 'expenses', name: tr('مصاريف', 'Expenses'), n: b.expenses, color: '#B9A3A8' },
    { key: 'profit', name: tr('ربح', 'Profit'), n: b.profit, color: '#D9728C' },
  ].filter((p) => p.n > 0);
  const row = (label: string, value: number) => <View style={{ flexDirection: 'row', gap: 12 }}><Txt color={SOFT} style={{ flex: 1 }}>{label}</Txt><Txt color={c.ink}>{num(value)}</Txt></View>;
  return (
    <View style={{ backgroundColor: c.box, borderRadius: 24, padding: 20, gap: 10 }}>
      <Txt v="heading" color={c.ink}>{title}</Txt>
      <Txt v="number" color={b.profit < 0 ? c.rose : c.accent} style={{ fontSize: 40, lineHeight: 52 }}>{money(shown)}</Txt>
      {income > 0 && b.profit >= 0 ? (
        <View style={{ gap: 8, marginBottom: 6 }} accessible accessibilityLabel={parts.map((p) => `${p.name} ${money(p.n)}`).join(SEP)}>
          <Grow across style={{ flexDirection: 'row', height: 16, gap: 2, borderRadius: 8, overflow: 'hidden' }}>
            {parts.map((p) => <View key={p.key} style={{ flex: p.n, backgroundColor: p.color }}>{p.key === 'profit' ? <LinearGradient colors={satin} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={{ flex: 1 }} /> : null}</View>)}
          </Grow>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 16 }}>
            {parts.map((p) => <View key={p.key} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: p.color }} /><Txt v="small" color={c.ink}>{p.name} {Math.round((p.n / income) * 100)}%</Txt></View>)}
          </View>
        </View>
      ) : null}
      {row(tr(`مبيعات ${num(b.orders)} طلب اتسلّم`, `Sales, ${num(b.orders)} delivered orders`), b.sales)}
      {b.discounts ? row(tr('خصومات', 'Discounts'), -b.discounts) : null}
      {row(tr('شحن مدفوع من العملاء', 'Shipping paid by customers'), b.shipping)}
      {b.refunds ? row(tr('مرتجعات', 'Returns'), -b.refunds) : null}
      {row(tr('تكلفة البضاعة', 'Cost of goods'), -b.cost)}
      {row(tr('مصاريف', 'Expenses'), -b.expenses)}
      {b.uncosted_pieces ? <Txt v="small" color={c.rose}>{tr(`${num(b.uncosted_pieces)} قطعة اتباعت من غير تكلفة مكتوبة، فالربح الحقيقي أقل من ده.`, `${num(b.uncosted_pieces)} pieces were sold with no cost entered, so the real profit is lower.`)}</Txt> : null}
    </View>
  );
}
