import { useState } from 'react';
import { View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { Bar, Button, Card, Chip, Failed, Field, Loading, Page, Txt, c, call, confirm } from '@remai/core';
import { useAction, useRole, type Role } from '../../lib/data';

export default function Team() {
  const me = useRole().session?.user.id;
  const q = useQuery({ queryKey: ['team'], queryFn: () => call<{ user_id: string; email: string; role: Role }[]>('list_staff') });
  const { busy, run } = useAction();
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<Role>('staff');
  const remove = async (m: string) => { if (await confirm({ title: `تشيل ${m} من الفريق؟`, text: 'مش هيقدر يفتح تطبيق الإدارة تاني.', yes: 'شيله', danger: true })) run(() => call('set_staff', { p_email: m, p_role: null }), 'اتشال من الفريق'); };
  return (
    <View style={{ flex: 1 }}>
      <Bar back title="فريق العمل" />
      <Page>
        {q.isError ? <Failed error={q.error} retry={() => q.refetch()} /> : !q.data ? <Loading /> : <Card>{q.data.map((x) => (
          <View key={x.user_id} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 48 }}>
            <View style={{ flex: 1 }}><Txt>{x.email}</Txt><Txt v="small">{x.role === 'owner' ? 'صاحب المتجر' : 'موظف'}</Txt></View>
            {x.user_id !== me ? <Button kind="plain" title="شيله" onPress={() => remove(x.email)} /> : null}
          </View>
        ))}</Card>}
        <Card style={{ gap: 14 }}>
          <Txt v="heading">ضيف حد للفريق</Txt>
          <Txt color={c.muted}>يعمل حساب بإيميله من تطبيق ريماي ويفعّله الأول، وبعدها اكتب الإيميل هنا.</Txt>
          <Field label="الإيميل" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} />
          <View style={{ flexDirection: 'row', gap: 8 }}><Chip title="موظف" on={role === 'staff'} onPress={() => setRole('staff')} /><Chip title="صاحب المتجر" on={role === 'owner'} onPress={() => setRole('owner')} /></View>
          <Txt v="small">{role === 'staff' ? 'الموظف بيدير الطلبات والمنتجات، ومش بيشوف التكلفة ولا الأرباح ولا الحسابات.' : 'صاحب المتجر بيشوف ويعدّل كل حاجة، ومنها الحسابات.'}</Txt>
          <Button title="ضيفه" busy={busy} disabled={!email.includes('@')} onPress={async () => { if (await run(() => call('set_staff', { p_email: email, p_role: role }), 'اتضاف للفريق')) setEmail(''); }} />
        </Card>
      </Page>
    </View>
  );
}
