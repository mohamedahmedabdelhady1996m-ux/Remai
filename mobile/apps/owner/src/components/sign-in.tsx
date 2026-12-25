import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { Room } from './room';
import { Button, Field, Mark, Txt, c, latinDigits, notifyError, supabase } from '@remai/core';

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
          <Txt v="title">إدارة ريماي</Txt>
          <Field label="الإيميل" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" />
          <Field label="كلمة السر" value={pass} onChangeText={setPass} secureTextEntry autoComplete="current-password" onSubmitEditing={go} />
          <Button title="ادخل" busy={busy} disabled={!email.trim() || !pass} onPress={go} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView></Room>
  );
}
