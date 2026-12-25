import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Bar, Button, Card, Page, Txt, c, call, notify, notifyError, queryClient, supabase, tr } from '@remai/core';
import { Room } from '../components/room';

export default function DeleteAccount() {
  const [busy, setBusy] = useState(false);
  const go = async () => {
    setBusy(true);
    try {
      await call('delete_my_account');
      await supabase.auth.signOut({ scope: 'local' });
      queryClient.clear();
      notify(tr('الحساب اتمسح', 'Your account was deleted'));
      router.dismissTo('/account');
    } catch (e) { notifyError(e); setBusy(false); }
  };
  return (
    <Room><Bar back title={tr('مسح الحساب', 'Delete account')} /><Page><Card>
      <Txt v="heading">{tr('الحساب هيتمسح نهائي', 'The account will be deleted for good')}</Txt>
      <Txt color={c.muted}>{tr('هنمسح الإيميل وبياناتك المحفوظة، ومش هتقدري ترجعي للطلبات القديمة. فواتير الطلبات اللي اتسلّمت بتفضل عند المتجر من غير اسمك وعنوانك ورقمك.', 'We will delete your email and saved details, and you will no longer see your past orders. The store keeps the bills of delivered orders without your name, address or number.')}</Txt>
      <Txt color={c.muted}>{tr('لو عندك طلب لسه ما وصلش، استنّي لما يوصل أو الغيه الأول.', 'If an order has not arrived yet, wait for it or cancel it first.')}</Txt>
      <Button kind="danger" title={tr('امسحي حسابي', 'Delete my account')} busy={busy} onPress={go} />
    </Card></Page></Room>
  );
}
