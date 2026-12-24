import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { Image } from 'expo-image';
import { Room } from './room';
import { Button, Field, Txt, c, notifyError, supabase } from '@remai/core';

export function SignIn() {
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [busy, setBusy] = useState(false);
  const go = async () => {
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password: pass });
    if (error) notifyError(error);
    setBusy(false);
  };
  return (
    <Room><KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24, gap: 28 }}>
        <Image source={require('../../assets/mark.webp')} accessibilityLabel="ريماي" style={{ width: 190, height: 144, alignSelf: 'center' }} contentFit="contain" />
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
