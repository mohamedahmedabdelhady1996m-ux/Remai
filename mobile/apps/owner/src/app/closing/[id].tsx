import { Share, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Share2 } from '@remai/core/src/icons';
import { Bar, Button, Card, Empty, Line, Loading, Page, Txt, c, dayTime, money, num, tr } from '@remai/core';
import { ProfitCard } from '../../components/books';
import { useClosings } from '../../lib/data';

export default function ClosingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useClosings();
  const x = q.data?.find((k) => k.id === Number(id));
  if (!x) return <View style={{ flex: 1 }}><Bar back title={tr('قفلة حساب', 'Closing')} />{q.isPending ? <Loading /> : <Empty title={tr('القفلة دي مش موجودة', 'This closing does not exist')} />}</View>;
  const gap = x.difference === 0 ? tr('مظبوطة', 'matches') : x.difference < 0 ? tr(`عجز ${money(-x.difference)}`, `Short by ${money(-x.difference)}`) : tr(`زيادة ${money(x.difference)}`, `Over by ${money(x.difference)}`);
  const text = [tr('قفلة حساب ريماي', 'Remai accounts closing'), tr(`من ${dayTime(x.period_start)} لـ ${dayTime(x.period_end)}`, `From ${dayTime(x.period_start)} to ${dayTime(x.period_end)}`), tr(`صافي الربح: ${money(x.report.profit)}`, `Net profit: ${money(x.report.profit)}`), tr(`الطلبات: ${x.report.orders}`, `Orders: ${x.report.orders}`), tr(`المبيعات: ${money(x.report.sales)}`, `Sales: ${money(x.report.sales)}`), tr(`المصاريف: ${money(x.report.expenses)}`, `Expenses: ${money(x.report.expenses)}`), tr(`الخزنة: ${money(x.counted_cash)} (${gap})`, `Cash: ${money(x.counted_cash)} (${gap})`)].join('\n');
  return (
    <View style={{ flex: 1 }}>
      <Bar back title={tr('قفلة حساب', 'Closing')} />
      <Page>
        <Txt color={c.muted}>{tr(`من ${dayTime(x.period_start)} لـ ${dayTime(x.period_end)}`, `From ${dayTime(x.period_start)} to ${dayTime(x.period_end)}`)}</Txt>
        <ProfitCard b={x.report} title={tr('ربح الفترة', 'Profit for the period')} />
        <Card>
          <Txt v="heading">{tr('الخزنة', 'Cash')}</Txt>
          <Line label={tr('رصيد أول الفترة', 'Opening balance')} value={num(x.opening_cash)} /><Line label={tr('فلوس طلبات وصلت', 'Received from orders')} value={num(x.report.cash_sales)} />
          <Line label={tr('إيداعات', 'Deposits')} value={num(x.report.deposits)} /><Line label={tr('مرتجعات اتدفعت', 'Refunds paid')} value={num(-x.report.refunds)} /><Line label={tr('مصاريف', 'Expenses')} value={num(-x.report.expenses)} /><Line label={tr('مسحوبات شخصية', 'Personal withdrawals')} value={num(-x.report.withdrawals)} />
          <Line strong label={tr('المفروض', 'Expected')} value={money(x.expected_cash)} /><Line strong label={tr('اللي اتعدّ فعلاً', 'Counted')} value={money(x.counted_cash)} />
          <Txt v="strong" color={x.difference < 0 ? c.rose : c.green}>{gap}</Txt>
          {x.note ? <Txt>{x.note}</Txt> : null}
        </Card>
        <Button kind="outline" icon={Share2} title={tr('ابعت الملخص', 'Send the summary')} onPress={() => Share.share({ message: text }).catch(() => {})} />
      </Page>
    </View>
  );
}
