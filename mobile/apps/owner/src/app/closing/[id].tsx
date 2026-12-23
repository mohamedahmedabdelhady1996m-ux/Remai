import { Share, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Share2 } from '@remai/core/src/icons';
import { Bar, Button, Card, Empty, Line, Loading, Page, Txt, c, dayTime, money, num } from '@remai/core';
import { ProfitCard } from '../../components/books';
import { useClosings } from '../../lib/data';

export default function ClosingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useClosings();
  const x = q.data?.find((k) => k.id === Number(id));
  if (!x) return <View style={{ flex: 1 }}><Bar back title="قفلة حساب" />{q.isPending ? <Loading /> : <Empty title="القفلة دي مش موجودة" />}</View>;
  const gap = x.difference === 0 ? 'مظبوطة' : x.difference < 0 ? `عجز ${money(-x.difference)}` : `زيادة ${money(x.difference)}`;
  const text = [`قفلة حساب ريماي`, `من ${dayTime(x.period_start)} لـ ${dayTime(x.period_end)}`, `صافي الربح: ${money(x.report.profit)}`, `الطلبات: ${x.report.orders}`, `المبيعات: ${money(x.report.sales)}`, `المصاريف: ${money(x.report.expenses)}`, `الخزنة: ${money(x.counted_cash)} (${gap})`].join('\n');
  return (
    <View style={{ flex: 1 }}>
      <Bar back title="قفلة حساب" />
      <Page>
        <Txt color={c.muted}>من {dayTime(x.period_start)} لـ {dayTime(x.period_end)}</Txt>
        <ProfitCard b={x.report} title="ربح الفترة" />
        <Card>
          <Txt v="heading">الخزنة</Txt>
          <Line label="رصيد أول الفترة" value={num(x.opening_cash)} /><Line label="فلوس طلبات وصلت" value={num(x.report.cash_sales)} />
          <Line label="إيداعات" value={num(x.report.deposits)} /><Line label="مرتجعات اتدفعت" value={num(-x.report.refunds)} /><Line label="مصاريف" value={num(-x.report.expenses)} /><Line label="مسحوبات شخصية" value={num(-x.report.withdrawals)} />
          <Line strong label="المفروض" value={money(x.expected_cash)} /><Line strong label="اللي اتعدّ فعلاً" value={money(x.counted_cash)} />
          <Txt v="strong" color={x.difference < 0 ? c.rose : c.green}>{gap}</Txt>
          {x.note ? <Txt>{x.note}</Txt> : null}
        </Card>
        <Button kind="outline" icon={Share2} title="ابعت الملخص" onPress={() => Share.share({ message: text }).catch(() => {})} />
      </Page>
    </View>
  );
}
