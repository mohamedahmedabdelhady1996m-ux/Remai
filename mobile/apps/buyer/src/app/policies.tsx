import { View } from 'react-native';
import { Bar, Card, PAY_NAME, Page, Txt, payWays, tr } from '@remai/core';
import { Room } from '../components/room';
import { useSettings, useZones } from '../lib/data';

export default function Policies() {
  const s = useSettings().data, zones = useZones().data ?? [];
  const where = zones.length && zones.length <= 5 ? tr(`بنوصّل ${zones.map((z) => z.name).join(' و')} بس حالياً،`, `We deliver to ${zones.map((z) => z.name).join(' and ')} only for now,`) : tr('بنوصّل', 'We deliver');
  const ways = s ? payWays(s).slice(1).map((w) => PAY_NAME[w]) : [];
  const items = [
    [tr('الشحن', 'Shipping'), tr(`${where} خلال 2 إلى 5 أيام عمل. تكلفة الشحن بتظهر لما تختاري المحافظة وقبل تأكيد الطلب.`, `${where} within 2 to 5 working days. The shipping cost shows when you choose your governorate, before you place the order.`)],
    [tr('الدفع', 'Payment'), tr(`كاش للمندوب عند الاستلام${ways.length ? `، أو تحويل ${ways.join(' أو ')}. رقم التحويل بيظهرلك بعد تأكيد الطلب` : ''}.`,
      `Cash to the courier on delivery${ways.length ? `, or a transfer by ${ways.join(' or ')}. The number to pay appears once you place the order` : ''}.`)],
    [tr('إلغاء الطلب', 'Cancelling'), tr('تقدري تلغي الطلب من صفحته طول ما لسه ما بدأناش نجهّزه.', 'You can cancel an order from its page until we start preparing it.')],
    [tr('بياناتك', 'Your details'), tr('بنحفظ الاسم والموبايل والعنوان والطلبات علشان نوصّل طلبك بس. لو عندك حساب تقدري تمسحيه من صفحة حسابي.', 'We keep your name, mobile, address and orders only to deliver to you. If you have an account, you can delete it from the Account page.')],
  ];
  return <Room><Bar back title={tr('الشحن والدفع والخصوصية', 'Shipping, payment and privacy')} /><Page><Card style={{ gap: 18 }}>{items.map(([t, x]) => <View key={t} style={{ gap: 2 }}><Txt v="heading">{t}</Txt><Txt>{x}</Txt></View>)}</Card></Page></Room>;
}
