import { useState } from 'react';
import { View } from 'react-native';
import { KeyRound } from '@remai/core/src/icons';
import { useQuery } from '@tanstack/react-query';
import { Bar, Button, Card, Chip, Failed, Field, Loading, Page, Sheet, Txt, c, call, callAsGuest, confirm, latinDigits, supabase } from '@remai/core';
import { useAction, useRole, type Role } from '../../lib/data';

const HINT = '8 حروف أو أرقام على الأقل.';
export default function Team() {
  const me = useRole().session?.user.id;
  const q = useQuery({ queryKey: ['team'], queryFn: () => call<{ user_id: string; email: string; role: Role }[]>('list_staff') });
  const { busy, run } = useAction();
  const [email, setEmail] = useState('');
  const [first, setFirst] = useState('');
  const [role, setRole] = useState<Role>('staff');
  const [who, setWho] = useState<{ email: string; role: Role } | null>(null);
  const [next, setNext] = useState('');
  const [pass, setPass] = useState('');
  // The database lets someone in by a one-time code. The app makes it and uses it on the spot, so nobody ever has to see one.
  const letIn = async (m: string, r: Role, password: string) => {
    const code = await call<string>('create_staff_code', { p_email: m, p_role: r });
    await callAsGuest('redeem_staff_code', { p_email: m, p_code: code, p_password: latinDigits(password) });
  };
  const remove = async (m: string) => { if (await confirm({ title: `تشيل ${m} من الفريق؟`, text: 'مش هيقدر يفتح تطبيق الإدارة تاني.', yes: 'شيله', danger: true })) run(() => call('set_staff', { p_email: m, p_role: null }), 'اتشال من الفريق'); };
  return (
    <View style={{ flex: 1 }}>
      <Bar back title="فريق العمل" />
      <Page>
        {q.isError ? <Failed error={q.error} retry={() => q.refetch()} /> : !q.data ? <Loading /> : <Card>{q.data.map((x) => (
          <View key={x.user_id} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 48 }}>
            <View style={{ flex: 1 }}><Txt>{x.email}</Txt><Txt v="small">{x.role === 'owner' ? 'صاحب المتجر' : 'موظف'}</Txt></View>
            {x.user_id !== me ? <Button kind="plain" title="كلمة السر" disabled={busy} onPress={() => { setNext(''); setWho(x); }} /> : null}
            {x.user_id !== me ? <Button kind="plain" title="شيله" onPress={() => remove(x.email)} /> : null}
          </View>
        ))}</Card>}
        <Card style={{ gap: 14 }}>
          <Txt v="heading">ضيف حد للفريق</Txt>
          <Txt color={c.muted}>اكتب إيميله وكلمة سر ليه، وهيدخل بيهم على طول.</Txt>
          <Field label="الإيميل" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="off" />
          <Field label="كلمة السر بتاعته" value={first} onChangeText={setFirst} autoCapitalize="none" autoCorrect={false} autoComplete="off" hint={HINT} />
          <View style={{ flexDirection: 'row', gap: 8 }}><Chip title="موظف" on={role === 'staff'} onPress={() => setRole('staff')} /><Chip title="صاحب المتجر" on={role === 'owner'} onPress={() => setRole('owner')} /></View>
          <Txt v="small">{role === 'staff' ? 'الموظف بيدير الطلبات والمنتجات، ومش بيشوف التكلفة ولا الأرباح ولا الحسابات.' : 'صاحب المتجر بيشوف ويعدّل كل حاجة، ومنها الحسابات.'}</Txt>
          <Button icon={KeyRound} title="ضيفه" busy={busy} disabled={!/^\S+@\S+\.\S+$/.test(email.trim()) || first.length < 8} onPress={async () => { if (await run(() => letIn(email.trim().toLowerCase(), role, first), 'اتضاف للفريق')) { setEmail(''); setFirst(''); } }} />
        </Card>
        <Card style={{ gap: 14 }}>
          <Txt v="heading">كلمة السر بتاعتك</Txt>
          <Field label="كلمة سر جديدة" value={pass} onChangeText={setPass} secureTextEntry autoComplete="new-password" hint={HINT} />
          <Button kind="outline" title="غيّرها" busy={busy} disabled={pass.length < 8} onPress={async () => { if (await run(async () => { const { error } = await supabase.auth.updateUser({ password: latinDigits(pass) }); if (error) throw error; }, 'كلمة السر اتغيّرت')) setPass(''); }} />
        </Card>
      </Page>
      <Sheet open={!!who} onClose={() => setWho(null)} title="كلمة سر جديدة">
        <Txt>{`لـ ${who?.email ?? ''}. القديمة مش هتشتغل بعدها.`}</Txt>
        <Field label="كلمة السر الجديدة" value={next} onChangeText={setNext} autoCapitalize="none" autoCorrect={false} autoComplete="off" hint={HINT} />
        <Button title="احفظها" busy={busy} disabled={next.length < 8} onPress={async () => { if (who && await run(() => letIn(who.email, who.role, next), 'كلمة السر اتغيّرت')) setWho(null); }} />
      </Sheet>
    </View>
  );
}
