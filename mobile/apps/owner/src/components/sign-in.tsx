import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { Room } from './room';
import { Button, Field, Mark, Txt, c, latinDigits, notifyError, supabase, tr, LangChips } from '@remai/core';

export function SignIn() {
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [busy, setBusy] = useState(false);
  const go = async () => {
    setBusy(true);
    // An Arabic keyboard writes its own digits: they count as the same password.
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password: latinDigits(pass) });
    if (error) notifyError(error);
    setBusy(false);
  };
  return (
    <Room><KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24, gap: 28 }}>
        <View style={{ alignSelf: 'center' }}><Mark width={210} name /></View>
        <View style={{ backgroundColor: c.paper, borderRadius: 20, padding: 20, gap: 14 }}>
          <Txt v="title">{tr('إدارة ريماي', 'Remai management')}</Txt>
          <Field label={tr('الإيميل', 'Email')} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" />
          <Field label={tr('كلمة السر', 'Password')} value={pass} onChangeText={setPass} secureTextEntry autoComplete="current-password" onSubmitEditing={go} />
          <Button title={tr('ادخل', 'Sign in')} busy={busy} disabled={!email.trim() || !pass} onPress={go} />
        </View>
        <View style={{ alignItems: 'center' }}><LangChips /></View>
      </ScrollView>
    </KeyboardAvoidingView></Room>
  );
}
