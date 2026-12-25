import { useEffect } from 'react';
import { Platform, View } from 'react-native';
import { Stack, router } from 'expo-router';
import { AppRoot, Button, DEMO, Empty, Failed, Loading, c, notify, queryClient, shellReady, supabase } from '@remai/core';
import { SignIn } from '../components/sign-in';
import { useRole } from '../lib/data';
import { kitAhead } from '../lib/kit';
import { canStage } from '../lib/studio';

export default function Layout() { return <AppRoot><Gate /></AppRoot>; }

function Gate() {
  const { session, role, error, retry } = useRole();
  const inside = !!role;
  useEffect(() => { // new orders show up on their own
    if (!inside || DEMO) return;
    const refresh = () => { for (const k of ['orders', 'order', 'dashboard', 'returns', 'books']) queryClient.invalidateQueries({ queryKey: [k] }); };
    const ch = supabase.channel('store')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'shop_orders' }, () => { notify('طلب جديد وصل'); refresh(); })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'shop_orders' }, refresh)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'shop_returns' }, () => { notify('طلب استرجاع جديد'); refresh(); })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [inside]);
  useEffect(() => { if (DEMO && session === null) supabase.auth.signInWithPassword({ email: 'owner@remai.example', password: 'demo' }); }, [session]);
  useEffect(() => { // on the web, pages load on demand: fetch the daily ones early
    if (Platform.OS === 'web' && inside) Promise.all([import('./(tabs)/orders'), import('./order/[id]'), import('./(tabs)/products'), import('./(tabs)/accounts')]).catch(() => {});
  }, [inside]);
  useEffect(() => { // the finder behind the photo backgrounds, once the app has settled
    if (!inside || DEMO || !canStage) return;
    const t = setTimeout(kitAhead, 6000); return () => clearTimeout(t);
  }, [inside]);
  const known = session === null ? !DEMO : !!error || role !== undefined;
  useEffect(() => { if (known) { const t = setTimeout(shellReady, 350); return () => clearTimeout(t); } }, [known]);
  const out = () => { supabase.auth.signOut({ scope: 'local' }); queryClient.clear(); router.replace('/'); };

  if (session === null) return DEMO ? <Blank><Loading /></Blank> : <SignIn />;
  if (error) return <Blank><Failed error={error} retry={() => retry()} /></Blank>;
  if (role === undefined) return <Blank><Loading /></Blank>;
  if (role === null) return <Blank><Empty title="الحساب ده مش من فريق ريماي" text="اطلب من صاحب المتجر يضيف إيميلك من صفحة فريق العمل." /><Button title="ادخل بحساب تاني" onPress={out} style={{ marginHorizontal: 24 }} /></Blank>;
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.tissue } }} />;
}
const Blank = ({ children }: { children: React.ReactNode }) => <View style={{ flex: 1, justifyContent: 'center', backgroundColor: c.tissue }}>{children}</View>;
