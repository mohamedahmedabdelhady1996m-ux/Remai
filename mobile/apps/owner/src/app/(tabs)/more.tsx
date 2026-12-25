import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Layers, LogOut, Settings, TicketPercent, Truck, Undo2, Users, type LucideIcon } from '@remai/core/src/icons';
import { Bar, Card, Page, Txt, c, confirm, queryClient, supabase, tr, SEP, LangChips, Onward } from '@remai/core';
import { useIsOwner, useRole } from '../../lib/data';

function Row({ icon: I, title, go }: { icon: LucideIcon; title: string; go: () => void }) {
  return <Pressable accessibilityRole="button" onPress={go} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 54 }}><I size={21} color={c.goldInk} strokeWidth={1.8} /><Txt style={{ flex: 1 }}>{title}</Txt><Onward size={18} color={c.muted} /></Pressable>;
}
export default function More() {
  const owner = useIsOwner();
  const email = useRole().session?.user.email;
  const out = async () => { if (await confirm({ title: tr('تسجّل الخروج؟', 'Sign out?'), yes: tr('سجّل الخروج', 'Sign out') })) { await supabase.auth.signOut({ scope: 'local' }); queryClient.clear(); } };
  return (
    <View style={{ flex: 1 }}>
      <Bar title={tr('المزيد', 'More')} />
      <Page>
        <Card style={{ gap: 0, paddingVertical: 6 }}>
          <Row icon={Undo2} title={tr('المرتجعات', 'Returns')} go={() => router.push('/returns')} />
          <Row icon={Layers} title={tr('الأقسام', 'Categories')} go={() => router.push('/settings/categories')} />
          {owner ? <>
            <Row icon={TicketPercent} title={tr('أكواد الخصم', 'Discount codes')} go={() => router.push('/settings/coupons')} />
            <Row icon={Truck} title={tr('أسعار الشحن', 'Shipping prices')} go={() => router.push('/settings/shipping')} />
            <Row icon={Settings} title={tr('إعدادات المتجر', 'Store settings')} go={() => router.push('/settings/store')} />
            <Row icon={Users} title={tr('فريق العمل', 'Team')} go={() => router.push('/settings/team')} />
          </> : null}
        </Card>
        <Card><Txt v="strong">{tr('اللغة', 'Language')}</Txt><LangChips /></Card>
        <Card style={{ gap: 0, paddingVertical: 6 }}><Row icon={LogOut} title={tr('تسجيل الخروج', 'Sign out')} go={out} /></Card>
        <Txt v="small" style={{ textAlign: 'center' }}>{email}{SEP}{owner ? tr('صاحب المتجر', 'Owner') : tr('موظف', 'Staff')}</Txt>
      </Page>
    </View>
  );
}
