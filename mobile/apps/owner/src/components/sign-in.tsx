import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { Room } from './room';
import { Button, Field, Mark, Txt, c, callAsGuest, latinDigits, notify, notifyError, supabase } from '@remai/core';

export function SignIn() {
  const [first, setFirst] = useState(false);
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [pass, setPass] = useState('');
  const [again, setAgain] = useState('');
  const [busy, setBusy] = useState(false);
  const mail = email.trim().toLowerCase();
  const turn = () => { setFirst(!first); setPass(''); setAgain(''); setCode(''); };
  const go = async () => {
    if (first && pass !== again) return notify('كلمتين السر مش زي بعض.', true);
    setBusy(true);
    try {
      // The code is checked under a guest identity of its own, so nothing here is signed in until the password is set.
      if (first) await callAsGuest('redeem_staff_code', { p_email: mail, p_code: latinDigits(code), p_password: pass });
      const { error } = await supabase.auth.signInWithPassword({ email: mail, password: pass });
      if (error) throw error;
    } catch (e) { notifyError(e); }
    setBusy(false);
  };
  const ok = !!mail && (first ? latinDigits(code).replace(/[^a-z0-9]/gi, '').length === 10 && pass.length >= 8 && !!again : !!pass);
  return (
    <Room><KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24, gap: 28 }}>
        <View style={{ alignSelf: 'center' }}><Mark width={210} name /></View>
        <View style={{ backgroundColor: c.paper, borderRadius: 20, padding: 20, gap: 14 }}>
          <View>
            <Txt v="title">{first ? 'اعمل كلمة السر بتاعتك' : 'إدارة ريماي'}</Txt>
            {first ? <Txt color={c.muted}>الكود بيتستخدم مرة واحدة. كلمة السر انت بس اللي هتعرفها.</Txt> : null}
          </View>
          <Field label="الإيميل" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" />
          {first ? <Field label="الكود اللي وصلك" value={code} onChangeText={setCode} autoCapitalize="characters" autoCorrect={false} autoComplete="off" maxLength={14} placeholder="ABCDE-23456" /> : null}
          <Field key={first ? 'new' : 'now'} label={first ? 'كلمة سر جديدة' : 'كلمة السر'} value={pass} onChangeText={setPass} secureTextEntry autoComplete={first ? 'new-password' : 'current-password'} hint={first ? '8 حروف أو أرقام على الأقل.' : undefined} onSubmitEditing={first ? undefined : go} />
          {first ? <Field label="اكتبها تاني" value={again} onChangeText={setAgain} secureTextEntry autoComplete="new-password" onSubmitEditing={go} /> : null}
          <Button title={first ? 'احفظها وادخل' : 'ادخل'} busy={busy} disabled={!ok} onPress={go} />
          <Button kind="plain" title={first ? 'عندي كلمة سر' : 'أول مرة، أو نسيت كلمة السر؟'} disabled={busy} onPress={turn} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView></Room>
  );
}
