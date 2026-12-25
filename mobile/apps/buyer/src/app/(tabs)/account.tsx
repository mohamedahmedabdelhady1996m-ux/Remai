import { Linking, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Heart, LogOut, MessageCircle, ReceiptText, UserRound, type LucideIcon } from '@remai/core/src/icons';
import { Bar, Button, Card, Page, Txt, c, confirm, notifyError, queryClient, supabase, LangChips, Onward, useSession, waLink, tr } from '@remai/core';
import { Room } from '../../components/room';
import { useSettings } from '../../lib/data';

function Row({ icon: I, title, onPress }: { icon: LucideIcon; title: string; onPress: () => void }) {
  return <Pressable accessibilityRole="button" onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 52 }}><I size={21} color={c.goldInk} strokeWidth={1.8} /><Txt style={{ flex: 1 }}>{title}</Txt><Onward size={18} color={c.muted} /></Pressable>;
}
export default function Account() {
  const user = useSession()?.user;
  const known = !!user && !user.is_anonymous;
  const wa = useSettings().data?.whatsapp;
  const out = async () => {
    if (!(await confirm({ title: tr('تسجّلي الخروج؟', 'Sign out?'), text: tr('طلباتك محفوظة وهتلاقيها لما تدخلي تاني.', 'Your orders are saved and will be here when you sign in again.'), yes: tr('سجّلي الخروج', 'Sign out') }))) return;
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    if (error) notifyError(error); else queryClient.removeQueries({ queryKey: ['orders'] });
  };
  return (
    <Room>
      <Bar title={tr('حسابي', 'Account')} />
      <Page>
        <Card>
          {known ? <><Txt v="heading">{tr('أهلاً بيكي', 'Welcome')}</Txt><Txt color={c.muted}>{user.email}</Txt></> : <>
            <Txt v="heading">{tr('احفظي طلباتك بحساب', 'Keep your orders in an account')}</Txt>
            <Txt color={c.muted}>{tr('تقدري تشتري من غير حساب. الحساب بيخلّي طلباتك معاكي لو غيّرتي الموبايل.', 'You can buy without an account. With one, your orders stay with you when you change phones.')}</Txt>
            <Button title={tr('اعملي حساب', 'Create an account')} onPress={() => router.push({ pathname: '/sign-in', params: { mode: 'new' } })} />
            <Button kind="plain" title={tr('عندي حساب', 'I have an account')} onPress={() => router.push('/sign-in')} />
          </>}
        </Card>
        <Card>
          <Txt v="strong">{tr('اللغة', 'Language')}</Txt>
          <LangChips />
        </Card>
        <Card style={{ gap: 0, paddingVertical: 6 }}>
          <Row icon={Heart} title={tr('المفضلة', 'Favourites')} onPress={() => router.push('/liked')} />
          <Row icon={ReceiptText} title={tr('الشحن والدفع والخصوصية', 'Shipping, payment and privacy')} onPress={() => router.push('/policies')} />
          {wa ? <Row icon={MessageCircle} title={tr('كلّمينا على واتساب', 'Message us on WhatsApp')} onPress={() => Linking.openURL(waLink(wa)).catch(notifyError)} /> : null}
          {known ? <Row icon={UserRound} title={tr('مسح الحساب', 'Delete account')} onPress={() => router.push('/delete-account')} /> : null}
          {known ? <Row icon={LogOut} title={tr('تسجيل الخروج', 'Sign out')} onPress={out} /> : null}
        </Card>
      </Page>
    </Room>
  );
}
