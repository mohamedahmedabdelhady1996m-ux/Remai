import { Linking, View } from 'react-native';
import { Copy, MessageCircle } from '@remai/core/src/icons';
import { Button, Card, PAY_NAME, Txt, c, copyText, font, ltr, money, notify, notifyError, waLink, type Order, type Settings, tr } from '@remai/core';

/** Where to send the money for an order that is paid by transfer. */
export function Transfer({ order: o, settings: s }: { order: Order; settings: Settings }) {
  const to = o.pay_method === 'instapay' ? s.instapay : s.vodafone_cash;
  if (!to) return null;
  const copy = async (text: string, done: string) => ((await copyText(text)) ? notify(done) : notify(tr('دوسي ضغطة طويلة على الرقم وانسخيه.', 'Press and hold the number to copy it.'), true));
  return (
    <Card style={{ gap: 14 }}>
      <View>
        <Txt v="heading">{tr(`حوّلي ${money(o.total)} ${PAY_NAME[o.pay_method]}`, `Send ${money(o.total)} by ${PAY_NAME[o.pay_method]}`)}</Txt>
        <Txt color={c.muted}>{tr('أول ما التحويل يوصل هيظهرلك هنا، وهنبدأ نجهّز طلبك.', 'Once the transfer arrives it shows here, and we start preparing your order.')}</Txt>
      </View>
      <View style={{ backgroundColor: c.roseTint, borderRadius: 14, padding: 14, gap: 2 }}>
        <Txt selectable style={{ fontFamily: font.bold, fontSize: 26, lineHeight: 38, letterSpacing: 1, textAlign: 'center' }}>{ltr(to)}</Txt>
        {o.pay_method === 'instapay' && s.instapay_name ? <Txt style={{ textAlign: 'center' }}>{tr(`باسم ${ltr(s.instapay_name)}`, `Name: ${ltr(s.instapay_name)}`)}</Txt> : null}
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Button icon={Copy} title={tr('انسخي الرقم', 'Copy number')} style={{ flex: 1 }} onPress={() => copy(to, tr('الرقم اتنسخ', 'Number copied'))} />
        <Button kind="outline" title={tr('انسخي المبلغ', 'Copy amount')} style={{ flex: 1 }} onPress={() => copy(String(o.total), tr('المبلغ اتنسخ', 'Amount copied'))} />
      </View>
      {o.pay_method === 'instapay' ? <Txt v="small">{tr(`اكتبي رقم الطلب ${o.id} في ملاحظة التحويل علشان نعرفه أسرع.`, `Write order number ${o.id} in the transfer note so we find it faster.`)}</Txt> : null}
      {s.whatsapp ? <Button kind="plain" icon={MessageCircle} title={tr('ابعتي صورة التحويل على واتساب', 'Send the receipt on WhatsApp')} onPress={() => Linking.openURL(waLink(s.whatsapp, tr(`حوّلت ${money(o.total)} لطلب ${o.id}`, `I sent ${money(o.total)} for order ${o.id}`))).catch(notifyError)} /> : null}
    </Card>
  );
}
