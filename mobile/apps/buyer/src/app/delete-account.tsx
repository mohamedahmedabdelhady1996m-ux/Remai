import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Bar, Button, Card, Page, Txt, c, call, notify, notifyError, queryClient, supabase } from '@remai/core';
import { Room } from '../components/room';

export default function DeleteAccount() {
  const [busy, setBusy] = useState(false);
  const go = async () => {
    setBusy(true);
    try {
      await call('delete_my_account');
      await supabase.auth.signOut({ scope: 'local' });
      queryClient.clear();
      notify('الحساب اتمسح');
      router.dismissTo('/account');
    } catch (e) { notifyError(e); setBusy(false); }
  };
  return (
    <Room><Bar back title="مسح الحساب" /><Page><Card>
      <Txt v="heading">الحساب هيتمسح نهائي</Txt>
      <Txt color={c.muted}>هنمسح الإيميل وبياناتك المحفوظة، ومش هتقدري ترجعي للطلبات القديمة. فواتير الطلبات اللي اتسلّمت بتفضل عند المتجر من غير اسمك وعنوانك ورقمك.</Txt>
      <Txt color={c.muted}>لو عندك طلب لسه ما وصلش، استنّي لما يوصل أو الغيه الأول.</Txt>
      <Button kind="danger" title="امسحي حسابي" busy={busy} onPress={go} />
    </Card></Page></Room>
  );
}
