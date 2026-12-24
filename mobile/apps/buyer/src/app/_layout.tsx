import { useEffect, useMemo, useState } from 'react';
import { Platform, View } from 'react-native';
import { SafeAreaInsetsContext, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Stack, usePathname } from 'expo-router';
import { AppRoot, bar, c } from '@remai/core';
import { Entrance } from '../components/entrance';
import { DeskBar } from '../components/desk-bar';
import { FlyLayer } from '../components/fly';
import { openFront } from '../lib/data';
import { useCurtain } from '../lib/curtain';
import { BAR, useWide } from '../lib/wide';

bar.light = true;
openFront();

/** Every page starts under the bar at the top of the window, the way it starts under the clock on a phone. */
function Room({ children }: { children: React.ReactNode }) {
  const { wide } = useWide(), { top, ...at } = useSafeAreaInsets(), inside = useMemo(() => ({ ...at, top: wide ? BAR : top }), [wide, top, at.left, at.right, at.bottom]);
  return <SafeAreaInsetsContext.Provider value={inside}>{children}{wide ? <DeskBar /> : null}</SafeAreaInsetsContext.Provider>;
}

export default function Layout() {
  const path = usePathname(), { wide } = useWide();
  const [opened, setOpened] = useState(path !== '/'); // a shared link goes straight to its page
  useEffect(() => { if (opened) useCurtain.setState({ open: true }); }, [opened]);
  useEffect(() => { // on the web, pages load on demand: fetch the buying path early so no step opens blank
    if (Platform.OS === 'web' && opened) Promise.all([import('./product/[id]'), import('./(tabs)/bag'), import('./(tabs)/shop'), import('./checkout'), import('./order/[id]')]).catch(() => {});
  }, [opened]);
  return (
    <AppRoot wide={wide}>
      <Room><View style={{ flex: 1 }}>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.tissue } }} />
        <FlyLayer />
        {opened ? null : <Entrance onOpen={() => useCurtain.setState({ open: true })} onGone={() => setOpened(true)} />}
      </View></Room>
    </AppRoot>
  );
}
