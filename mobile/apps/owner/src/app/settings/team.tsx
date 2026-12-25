import { useState } from 'react';
import { View } from 'react-native';
import { KeyRound } from '@remai/core/src/icons';
import { useQuery } from '@tanstack/react-query';
import { Bar, Button, Card, Chip, Failed, Field, Loading, Page, Sheet, Txt, c, call, callAsGuest, confirm, latinDigits, supabase, tr } from '@remai/core';
import { useAction, useRole, type Role } from '../../lib/data';

const HINT = tr('8 حروف أو أرقام على الأقل.', 'At least 8 letters or numbers.');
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
  const remove = async (m: string) => { if (await confirm({ title: tr(`تشيل ${m} من الفريق؟`, `Remove ${m} from the team?`), text: tr('مش هيقدر يفتح تطبيق الإدارة تاني.', 'They will no longer be able to open the management app.'), yes: tr('شيله', 'Remove'), danger: true })) run(() => call('set_staff', { p_email: m, p_role: null }), tr('اتشال من الفريق', 'Removed from the team')); };
  return (
    <View style={{ flex: 1 }}>
      <Bar back title={tr('فريق العمل', 'Team')} />
      <Page>
        {q.isError ? <Failed error={q.error} retry={() => q.refetch()} /> : !q.data ? <Loading /> : <Card>{q.data.map((x) => (
          <View key={x.user_id} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 48 }}>
            <View style={{ flex: 1 }}><Txt>{x.email}</Txt><Txt v="small">{x.role === 'owner' ? tr('صاحب المتجر', 'Owner') : tr('موظف', 'Staff')}</Txt></View>
            {x.user_id !== me ? <Button kind="plain" title={tr('كلمة السر', 'Password')} disabled={busy} onPress={() => { setNext(''); setWho(x); }} /> : null}
            {x.user_id !== me ? <Button kind="plain" title={tr('شيله', 'Remove')} onPress={() => remove(x.email)} /> : null}
          </View>
        ))}</Card>}
        <Card style={{ gap: 14 }}>
          <Txt v="heading">{tr('ضيف حد للفريق', 'Add someone to the team')}</Txt>
          <Txt color={c.muted}>{tr('اكتب إيميله وكلمة سر ليه، وهيدخل بيهم على طول.', 'Enter their email and a password for them. They can sign in right away.')}</Txt>
          <Field label={tr('الإيميل', 'Email')} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="off" />
          <Field label={tr('كلمة السر بتاعته', 'Their password')} value={first} onChangeText={setFirst} autoCapitalize="none" autoCorrect={false} autoComplete="off" hint={HINT} />
          <View style={{ flexDirection: 'row', gap: 8 }}><Chip title={tr('موظف', 'Staff')} on={role === 'staff'} onPress={() => setRole('staff')} /><Chip title={tr('صاحب المتجر', 'Owner')} on={role === 'owner'} onPress={() => setRole('owner')} /></View>
          <Txt v="small">{role === 'staff' ? tr('الموظف بيدير الطلبات والمنتجات، ومش بيشوف التكلفة ولا الأرباح ولا الحسابات.', 'Staff manage orders and products. They do not see costs, profit or accounts.') : tr('صاحب المتجر بيشوف ويعدّل كل حاجة، ومنها الحسابات.', 'An owner sees and changes everything, including the accounts.')}</Txt>
          <Button icon={KeyRound} title={tr('ضيفه', 'Add')} busy={busy} disabled={!/^\S+@\S+\.\S+$/.test(email.trim()) || first.length < 8} onPress={async () => { if (await run(() => letIn(email.trim().toLowerCase(), role, first), tr('اتضاف للفريق', 'Added to the team'))) { setEmail(''); setFirst(''); } }} />
        </Card>
        <Card style={{ gap: 14 }}>
          <Txt v="heading">{tr('كلمة السر بتاعتك', 'Your password')}</Txt>
          <Field label={tr('كلمة سر جديدة', 'New password')} value={pass} onChangeText={setPass} secureTextEntry autoComplete="new-password" hint={HINT} />
          <Button kind="outline" title={tr('غيّرها', 'Change it')} busy={busy} disabled={pass.length < 8} onPress={async () => { if (await run(async () => { const { error } = await supabase.auth.updateUser({ password: latinDigits(pass) }); if (error) throw error; }, tr('كلمة السر اتغيّرت', 'Password changed'))) setPass(''); }} />
        </Card>
      </Page>
      <Sheet open={!!who} onClose={() => setWho(null)} title={tr('كلمة سر جديدة', 'New password')}>
        <Txt>{tr(`لـ ${who?.email ?? ''}. القديمة مش هتشتغل بعدها.`, `For ${who?.email ?? ''}. The old one stops working.`)}</Txt>
        <Field label={tr('كلمة السر الجديدة', 'New password')} value={next} onChangeText={setNext} autoCapitalize="none" autoCorrect={false} autoComplete="off" hint={HINT} />
        <Button title={tr('احفظها', 'Save')} busy={busy} disabled={next.length < 8} onPress={async () => { if (who && await run(() => letIn(who.email, who.role, next), tr('كلمة السر اتغيّرت', 'Password changed'))) setWho(null); }} />
      </Sheet>
    </View>
  );
}
