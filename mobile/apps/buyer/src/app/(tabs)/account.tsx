import { Linking, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { ChevronLeft, Heart, LogOut, MessageCircle, ReceiptText, UserRound, type LucideIcon } from '@remai/core/src/icons';
import { Bar, Button, Card, Page, Txt, c, confirm, notifyError, queryClient, supabase, useSession, waLink } from '@remai/core';
import { Room } from '../../components/room';
import { useSettings } from '../../lib/data';

function Row({ icon: I, title, onPress }: { icon: LucideIcon; title: string; onPress: () => void }) {
  return <Pressable accessibilityRole="button" onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 52 }}><I size={21} color={c.goldInk} strokeWidth={1.8} /><Txt style={{ flex: 1 }}>{title}</Txt><ChevronLeft size={18} color={c.muted} /></Pressable>;
}
export default function Account() {
  const user = useSession()?.user;
  const known = !!user && !user.is_anonymous;
  const wa = useSettings().data?.whatsapp;
  const out = async () => {
    if (!(await confirm({ title: 'تسجّلي الخروج؟', text: 'طلباتك محفوظة وهتلاقيها لما تدخلي تاني.', yes: 'سجّلي الخروج' }))) return;
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    if (error) notifyError(error); else queryClient.removeQueries({ queryKey: ['orders'] });
  };
  return (
    <Room>
      <Bar title="حسابي" />
      <Page>
        <Card>
          {known ? <><Txt v="heading">أهلاً بيكي</Txt><Txt color={c.muted}>{user.email}</Txt></> : <>
            <Txt v="heading">احفظي طلباتك بحساب</Txt>
            <Txt color={c.muted}>تقدري تشتري من غير حساب. الحساب بيخلّي طلباتك معاكي لو غيّرتي الموبايل.</Txt>
            <Button title="اعملي حساب" onPress={() => router.push({ pathname: '/sign-in', params: { mode: 'new' } })} />
            <Button kind="plain" title="عندي حساب" onPress={() => router.push('/sign-in')} />
          </>}
        </Card>
        <Card style={{ gap: 0, paddingVertical: 6 }}>
          <Row icon={Heart} title="المفضلة" onPress={() => router.push('/liked')} />
          <Row icon={ReceiptText} title="الشحن والاستبدال والخصوصية" onPress={() => router.push('/policies')} />
          {wa ? <Row icon={MessageCircle} title="كلّمينا على واتساب" onPress={() => Linking.openURL(waLink(wa)).catch(notifyError)} /> : null}
          {known ? <Row icon={UserRound} title="مسح الحساب" onPress={() => router.push('/delete-account')} /> : null}
          {known ? <Row icon={LogOut} title="تسجيل الخروج" onPress={out} /> : null}
        </Card>
      </Page>
    </Room>
  );
}
