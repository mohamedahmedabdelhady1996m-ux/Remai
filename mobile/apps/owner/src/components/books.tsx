import { View } from 'react-native';
import { Card, Line, Txt, c, money, num } from '@remai/core';
import type { Books } from '../lib/data';

/** Profit, as a sum the owner can follow line by line. */
export function ProfitCard({ b, title }: { b: Books; title: string }) {
  return (
    <Card>
      <Txt v="heading">{title}</Txt>
      <Txt v="number" color={b.profit < 0 ? c.rose : c.green}>{money(b.profit)}</Txt>
      <Line label={`مبيعات ${num(b.orders)} طلب اتسلّم`} value={num(b.sales)} />
      {b.discounts ? <Line label="خصومات" value={num(-b.discounts)} /> : null}
      <Line label="شحن مدفوع من العملاء" value={num(b.shipping)} />
      {b.refunds ? <Line label="مرتجعات" value={num(-b.refunds)} /> : null}
      <Line label="تكلفة البضاعة" value={num(-b.cost)} />
      <Line label="مصاريف" value={num(-b.expenses)} />
      <View style={{ height: 1, backgroundColor: c.line }} />
      <Line strong label={b.profit < 0 ? 'صافي الخسارة' : 'صافي الربح'} value={money(b.profit)} />
      {b.uncosted_pieces ? <Txt v="small" color={c.rose}>{num(b.uncosted_pieces)} قطعة اتباعت من غير تكلفة مكتوبة، فالربح الحقيقي أقل من ده.</Txt> : null}
    </Card>
  );
}
