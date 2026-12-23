import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { ChevronLeft, Layers, LogOut, Settings, TicketPercent, Truck, Undo2, Users, type LucideIcon } from '@remai/core/src/icons';
import { Bar, Card, Page, Txt, c, confirm, queryClient, supabase } from '@remai/core';
import { useIsOwner, useRole } from '../../lib/data';

function Row({ icon: I, title, go }: { icon: LucideIcon; title: string; go: () => void }) {
  return <Pressable accessibilityRole="button" onPress={go} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 54 }}><I size={21} color={c.goldInk} strokeWidth={1.8} /><Txt style={{ flex: 1 }}>{title}</Txt><ChevronLeft size={18} color={c.muted} /></Pressable>;
}
export default function More() {
  const owner = useIsOwner();
  const email = useRole().session?.user.email;
  const out = async () => { if (await confirm({ title: 'تسجّل الخروج؟', yes: 'سجّل الخروج' })) { await supabase.auth.signOut({ scope: 'local' }); queryClient.clear(); } };
  return (
    <View style={{ flex: 1 }}>
      <Bar title="المزيد" />
      <Page>
        <Card style={{ gap: 0, paddingVertical: 6 }}>
          <Row icon={Undo2} title="المرتجعات" go={() => router.push('/returns')} />
          <Row icon={Layers} title="الأقسام" go={() => router.push('/settings/categories')} />
          {owner ? <>
            <Row icon={TicketPercent} title="أكواد الخصم" go={() => router.push('/settings/coupons')} />
            <Row icon={Truck} title="أسعار الشحن" go={() => router.push('/settings/shipping')} />
            <Row icon={Settings} title="إعدادات المتجر" go={() => router.push('/settings/store')} />
            <Row icon={Users} title="فريق العمل" go={() => router.push('/settings/team')} />
          </> : null}
        </Card>
        <Card style={{ gap: 0, paddingVertical: 6 }}><Row icon={LogOut} title="تسجيل الخروج" go={out} /></Card>
        <Txt v="small" style={{ textAlign: 'center' }}>{email}، {owner ? 'صاحب المتجر' : 'موظف'}</Txt>
      </Page>
    </View>
  );
}
