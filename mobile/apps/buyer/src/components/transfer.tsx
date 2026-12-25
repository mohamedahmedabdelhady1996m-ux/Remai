import { Linking, View } from 'react-native';
import { Copy, MessageCircle } from '@remai/core/src/icons';
import { Button, Card, PAY_NAME, Txt, c, copyText, font, ltr, money, notify, notifyError, waLink, type Order, type Settings } from '@remai/core';

/** Where to send the money for an order that is paid by transfer. */
export function Transfer({ order: o, settings: s }: { order: Order; settings: Settings }) {
  const to = o.pay_method === 'instapay' ? s.instapay : s.vodafone_cash;
  if (!to) return null;
  const copy = async (text: string, done: string) => ((await copyText(text)) ? notify(done) : notify('دوسي ضغطة طويلة على الرقم وانسخيه.', true));
  return (
    <Card style={{ gap: 14 }}>
      <View>
        <Txt v="heading">{`حوّلي ${money(o.total)} ${PAY_NAME[o.pay_method]}`}</Txt>
        <Txt color={c.muted}>أول ما التحويل يوصل هيظهرلك هنا، وهنبدأ نجهّز طلبك.</Txt>
      </View>
      <View style={{ backgroundColor: c.roseTint, borderRadius: 14, padding: 14, gap: 2 }}>
        <Txt selectable style={{ fontFamily: font.bold, fontSize: 26, lineHeight: 38, letterSpacing: 1, textAlign: 'center' }}>{ltr(to)}</Txt>
        {o.pay_method === 'instapay' && s.instapay_name ? <Txt style={{ textAlign: 'center' }}>{`باسم ${ltr(s.instapay_name)}`}</Txt> : null}
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Button icon={Copy} title="انسخي الرقم" style={{ flex: 1 }} onPress={() => copy(to, 'الرقم اتنسخ')} />
        <Button kind="outline" title="انسخي المبلغ" style={{ flex: 1 }} onPress={() => copy(String(o.total), 'المبلغ اتنسخ')} />
      </View>
      {o.pay_method === 'instapay' ? <Txt v="small">{`اكتبي رقم الطلب ${o.id} في ملاحظة التحويل علشان نعرفه أسرع.`}</Txt> : null}
      {s.whatsapp ? <Button kind="plain" icon={MessageCircle} title="ابعتي صورة التحويل على واتساب" onPress={() => Linking.openURL(waLink(s.whatsapp, `حوّلت ${money(o.total)} لطلب ${o.id}`)).catch(notifyError)} /> : null}
    </Card>
  );
}
