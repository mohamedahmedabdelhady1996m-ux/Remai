import { useState } from 'react';
import { Share, View } from 'react-native';
import { Copy, KeyRound, Share2 } from '@remai/core/src/icons';
import { useQuery } from '@tanstack/react-query';
import { Bar, Button, Card, Chip, Failed, Field, Loading, Page, Sheet, Txt, c, call, confirm, copyText, font, ltr, notify, notifyError, supabase } from '@remai/core';
import { useAction, useRole, type Role } from '../../lib/data';

export default function Team() {
  const me = useRole().session?.user.id;
  const q = useQuery({ queryKey: ['team'], queryFn: () => call<{ user_id: string; email: string; role: Role }[]>('list_staff') });
  const { busy, run } = useAction();
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<Role>('staff');
  const [code, setCode] = useState<{ email: string; code: string } | null>(null);
  const [pass, setPass] = useState('');
  const give = (m: string, r: Role) => run(async () => setCode({ email: m, code: await call<string>('create_staff_code', { p_email: m, p_role: r }) }), 'الكود جاهز');
  const fresh = async (m: string, r: Role) => { if (await confirm({ title: `كود جديد لـ ${m}؟`, text: 'بيعمل بيه كلمة سر جديدة لو نسي القديمة.', yes: 'اعمل الكود' })) give(m, r); };
  const message = code ? `كود الدخول لإدارة ريماي: ${code.code}\nافتح تطبيق الإدارة، ودوس "أول مرة، أو نسيت كلمة السر؟"، واكتب إيميلك ${code.email} والكود، واختار كلمة سر ليك انت بس.\nالكود شغال 7 أيام ومرة واحدة.` : '';
  const remove = async (m: string) => { if (await confirm({ title: `تشيل ${m} من الفريق؟`, text: 'مش هيقدر يفتح تطبيق الإدارة تاني.', yes: 'شيله', danger: true })) run(() => call('set_staff', { p_email: m, p_role: null }), 'اتشال من الفريق'); };
  return (
    <View style={{ flex: 1 }}>
      <Bar back title="فريق العمل" />
      <Page>
        {q.isError ? <Failed error={q.error} retry={() => q.refetch()} /> : !q.data ? <Loading /> : <Card>{q.data.map((x) => (
          <View key={x.user_id} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 48 }}>
            <View style={{ flex: 1 }}><Txt>{x.email}</Txt><Txt v="small">{x.role === 'owner' ? 'صاحب المتجر' : 'موظف'}</Txt></View>
            {x.user_id !== me ? <Button kind="plain" title="كود جديد" disabled={busy} onPress={() => fresh(x.email, x.role)} /> : null}
            {x.user_id !== me ? <Button kind="plain" title="شيله" onPress={() => remove(x.email)} /> : null}
          </View>
        ))}</Card>}
        <Card style={{ gap: 14 }}>
          <Txt v="heading">ضيف حد للفريق</Txt>
          <Txt color={c.muted}>اكتب إيميله وهيطلعلك كود تبعتهوله. بيدخل بيه أول مرة ويختار كلمة السر بنفسه.</Txt>
          <Field label="الإيميل" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} />
          <View style={{ flexDirection: 'row', gap: 8 }}><Chip title="موظف" on={role === 'staff'} onPress={() => setRole('staff')} /><Chip title="صاحب المتجر" on={role === 'owner'} onPress={() => setRole('owner')} /></View>
          <Txt v="small">{role === 'staff' ? 'الموظف بيدير الطلبات والمنتجات، ومش بيشوف التكلفة ولا الأرباح ولا الحسابات.' : 'صاحب المتجر بيشوف ويعدّل كل حاجة، ومنها الحسابات.'}</Txt>
          <Button icon={KeyRound} title="اعمل كود دخول" busy={busy} disabled={!/^\S+@\S+\.\S+$/.test(email.trim())} onPress={async () => { if (await give(email.trim().toLowerCase(), role)) setEmail(''); }} />
        </Card>
        <Card style={{ gap: 14 }}>
          <Txt v="heading">كلمة السر بتاعتك</Txt>
          <Field label="كلمة سر جديدة" value={pass} onChangeText={setPass} secureTextEntry autoComplete="new-password" hint="8 حروف أو أرقام على الأقل." />
          <Button kind="outline" title="غيّرها" busy={busy} disabled={pass.length < 8} onPress={async () => { if (await run(async () => { const { error } = await supabase.auth.updateUser({ password: pass }); if (error) throw error; }, 'كلمة السر اتغيّرت')) setPass(''); }} />
        </Card>
      </Page>
      <Sheet open={!!code} onClose={() => setCode(null)} title="كود الدخول">
        <Txt>{`ابعته لـ ${code?.email ?? ''} بس. مش هيظهر تاني بعد ما تقفل.`}</Txt>
        <Txt selectable style={{ fontFamily: font.bold, fontSize: 28, lineHeight: 44, letterSpacing: 2, textAlign: 'center' }}>{ltr(code?.code ?? '')}</Txt>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button icon={Share2} title="ابعته" style={{ flex: 1 }} onPress={() => Share.share({ message }).catch(notifyError)} />
          <Button kind="outline" icon={Copy} title="انسخه" style={{ flex: 1 }} onPress={async () => { const done = await copyText(message); notify(done ? 'الرسالة اتنسخت' : 'اضغط على الكود وانسخه.', !done); }} />
        </View>
      </Sheet>
    </View>
  );
}
