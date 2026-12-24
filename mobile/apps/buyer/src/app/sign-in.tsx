import { useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Bar, Button, Card, Field, Page, Txt, c, notify, notifyError, queryClient, supabase } from '@remai/core';
import { Room } from '../components/room';

export default function SignIn() {
  const p = useLocalSearchParams<{ mode?: string }>();
  const [isNew, setNew] = useState(p.mode === 'new');
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const mail = email.trim().toLowerCase();
  const ok = /^\S+@\S+\.\S+$/.test(mail) && pass.length >= (isNew ? 8 : 1);

  const go = async () => {
    setBusy(true);
    try {
      if (isNew) {
        const { data } = await supabase.auth.getSession();
        // A guest keeps the same identity, so orders already placed stay with the new account.
        const r = data.session?.user.is_anonymous ? await supabase.auth.updateUser({ email: mail, password: pass }) : await supabase.auth.signUp({ email: mail, password: pass });
        if (r.error) throw r.error;
        if (!r.data.user?.email_confirmed_at) { setSent(true); return; }
      } else {
        const r = await supabase.auth.signInWithPassword({ email: mail, password: pass });
        if (r.error) throw r.error;
      }
      queryClient.invalidateQueries();
      notify('أهلاً بيكي');
      router.dismissTo('/account');
    } catch (e) { notifyError(e); } finally { setBusy(false); }
  };

  return (
    <Room>
      <Bar back title={isNew ? 'حساب جديد' : 'تسجيل الدخول'} />
      <Page>
        {sent ? (
          <Card><Txt v="heading">فاضل خطوة</Txt><Txt color={c.muted}>بعتنا رسالة تفعيل على {mail}. افتحيها ودوسي على اللينك، وبعدها سجّلي دخول.</Txt><Button title="فعّلت، دخّليني" onPress={() => { setSent(false); setNew(false); }} /></Card>
        ) : (
          <Card style={{ gap: 14 }}>
            <Field label="الإيميل" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" autoCorrect={false} />
            <Field label="كلمة السر" value={pass} onChangeText={setPass} secureTextEntry autoComplete={isNew ? 'new-password' : 'current-password'} hint={isNew ? '8 حروف أو أرقام على الأقل.' : undefined} />
            <Button title={isNew ? 'اعملي الحساب' : 'ادخلي'} busy={busy} disabled={!ok} onPress={go} />
            <Button kind="plain" title={isNew ? 'عندي حساب' : 'اعملي حساب جديد'} onPress={() => setNew(!isNew)} />
          </Card>
        )}
      </Page>
    </Room>
  );
}
