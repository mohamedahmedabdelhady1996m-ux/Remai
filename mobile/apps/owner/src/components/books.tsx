import { View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Grow, Txt, c, money, num, satin, useCount } from '@remai/core';
import type { Books } from '../lib/data';

const SOFT = '#AA9D8C';
/** Profit: the figure, where the money went, then the sum line by line. */
export function ProfitCard({ b, title }: { b: Books; title: string }) {
  const shown = useCount(b.profit);
  const income = b.sales - b.discounts + b.shipping - b.refunds;
  const parts = [
    { key: 'cost', name: 'بضاعة', n: b.cost, color: '#A5673F' },
    { key: 'expenses', name: 'مصاريف', n: b.expenses, color: '#6E6458' },
    { key: 'profit', name: 'ربح', n: b.profit, color: '#E4B765' },
  ].filter((p) => p.n > 0);
  const row = (label: string, value: number) => <View style={{ flexDirection: 'row', gap: 12 }}><Txt color={SOFT} style={{ flex: 1 }}>{label}</Txt><Txt color="#FFF">{num(value)}</Txt></View>;
  return (
    <View style={{ backgroundColor: c.box, borderRadius: 24, padding: 20, gap: 10 }}>
      <Txt v="heading" color="#FFF">{title}</Txt>
      <Txt v="number" color={b.profit < 0 ? '#F59AAE' : c.goldLight} style={{ fontSize: 40, lineHeight: 52 }}>{money(shown)}</Txt>
      {income > 0 && b.profit >= 0 ? (
        <View style={{ gap: 8, marginBottom: 6 }} accessible accessibilityLabel={parts.map((p) => `${p.name} ${money(p.n)}`).join('، ')}>
          <Grow across style={{ flexDirection: 'row', height: 16, gap: 2, borderRadius: 8, overflow: 'hidden' }}>
            {parts.map((p) => <View key={p.key} style={{ flex: p.n, backgroundColor: p.color }}>{p.key === 'profit' ? <LinearGradient colors={satin} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={{ flex: 1 }} /> : null}</View>)}
          </Grow>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 16 }}>
            {parts.map((p) => <View key={p.key} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: p.color }} /><Txt v="small" color="#FFF">{p.name} {Math.round((p.n / income) * 100)}%</Txt></View>)}
          </View>
        </View>
      ) : null}
      {row(`مبيعات ${num(b.orders)} طلب اتسلّم`, b.sales)}
      {b.discounts ? row('خصومات', -b.discounts) : null}
      {row('شحن مدفوع من العملاء', b.shipping)}
      {b.refunds ? row('مرتجعات', -b.refunds) : null}
      {row('تكلفة البضاعة', -b.cost)}
      {row('مصاريف', -b.expenses)}
      {b.uncosted_pieces ? <Txt v="small" color="#F59AAE">{num(b.uncosted_pieces)} قطعة اتباعت من غير تكلفة مكتوبة، فالربح الحقيقي أقل من ده.</Txt> : null}
    </View>
  );
}
