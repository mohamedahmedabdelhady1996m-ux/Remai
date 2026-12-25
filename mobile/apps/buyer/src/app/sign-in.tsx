import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { Bar, Button, Card, Field, Page, call, notify, notifyError, queryClient, supabase, tr } from '@remai/core';
import { Room } from '../components/room';
import { ensureUser } from '../lib/data';

export default function SignIn() {
  const p = useLocalSearchParams<{ mode?: string }>();
  const [isNew, setNew] = useState(p.mode === 'new');
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [busy, setBusy] = useState(false);
  const mail = email.trim().toLowerCase();
  const ok = /^\S+@\S+\.\S+$/.test(mail) && pass.length >= (isNew ? 8 : 1);

  const go = async () => {
    setBusy(true);
    try {
      if (isNew) {
        await ensureUser(); // a guest keeps the same identity, so orders already placed stay with the new account
        await call('create_my_login', { p_email: mail, p_password: pass });
      }
      const r = await supabase.auth.signInWithPassword({ email: mail, password: pass });
      if (r.error) throw r.error;
      queryClient.invalidateQueries();
      notify(tr('أهلاً بيكي', 'Welcome'));
      router.dismissTo('/account');
    } catch (e) { notifyError(e); } finally { setBusy(false); }
  };

  return (
    <Room>
      <Bar back title={isNew ? tr('حساب جديد', 'New account') : tr('تسجيل الدخول', 'Sign in')} />
      <Page>
          <Card style={{ gap: 14 }}>
            <Field label={tr('الإيميل', 'Email')} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" autoCorrect={false} />
            <Field label={tr('كلمة السر', 'Password')} value={pass} onChangeText={setPass} secureTextEntry autoComplete={isNew ? 'new-password' : 'current-password'} hint={isNew ? tr('8 حروف أو أرقام على الأقل.', 'At least 8 letters or numbers.') : undefined} />
            <Button title={isNew ? tr('اعملي الحساب', 'Create the account') : tr('ادخلي', 'Sign in')} busy={busy} disabled={!ok} onPress={go} />
            <Button kind="plain" title={isNew ? tr('عندي حساب', 'I have an account') : tr('اعملي حساب جديد', 'Create a new account')} onPress={() => setNew(!isNew)} />
          </Card>
      </Page>
    </Room>
  );
}
