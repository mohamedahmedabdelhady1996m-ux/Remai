import { View } from 'react-native';
import { Bar, Card, PAY_NAME, Page, Txt, payWays } from '@remai/core';
import { Room } from '../components/room';
import { useSettings, useZones } from '../lib/data';

export default function Policies() {
  const s = useSettings().data, zones = useZones().data ?? [];
  const where = zones.length && zones.length <= 5 ? `بنوصّل ${zones.map((z) => z.name).join(' و')} بس حالياً،` : 'بنوصّل';
  const ways = s ? payWays(s).slice(1).map((w) => PAY_NAME[w]) : [];
  const items = [
    ['الشحن', `${where} خلال 2 إلى 5 أيام عمل. تكلفة الشحن بتظهر لما تختاري المحافظة وقبل تأكيد الطلب.`],
    ['الدفع', `كاش للمندوب عند الاستلام${ways.length ? `، أو تحويل ${ways.join(' أو ')}. رقم التحويل بيظهرلك بعد تأكيد الطلب` : ''}.`],
    ['الاستبدال والاسترجاع', `خلال ${s?.return_days ?? 14} يوم من الاستلام، والقطعة بحالتها وبالعلبة الأصلية. افتحي الطلب ودوسي "اطلبي استرجاع"، والمبلغ بيترد بعد ما نستلم القطعة ونفحصها.`],
    ['إلغاء الطلب', 'تقدري تلغي الطلب من صفحته طول ما لسه ما بدأناش نجهّزه.'],
    ['بياناتك', 'بنحفظ الاسم والموبايل والعنوان والطلبات علشان نوصّل طلبك بس. لو عندك حساب تقدري تمسحيه من صفحة حسابي.'],
  ];
  return <Room><Bar back title="الشحن والاستبدال والخصوصية" /><Page><Card style={{ gap: 18 }}>{items.map(([t, x]) => <View key={t} style={{ gap: 2 }}><Txt v="heading">{t}</Txt><Txt>{x}</Txt></View>)}</Card></Page></Room>;
}
