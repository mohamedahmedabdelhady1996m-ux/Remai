import { useEffect, useState } from 'react';
import { Platform, View } from 'react-native';
import { Stack } from 'expo-router';
import { AppRoot, c } from '@remai/core';
import { Entrance } from '../components/entrance';
import { FlyLayer } from '../components/fly';
import { useCurtain } from '../lib/curtain';

export default function Layout() {
  const [opened, setOpened] = useState(false);
  useEffect(() => { // on the web, pages load on demand: fetch the buying path early so no step opens blank
    if (Platform.OS === 'web' && opened) Promise.all([import('./product/[id]'), import('./(tabs)/bag'), import('./(tabs)/shop'), import('./checkout'), import('./order/[id]')]).catch(() => {});
  }, [opened]);
  return (
    <AppRoot>
      <View style={{ flex: 1 }}>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.tissue } }} />
        <FlyLayer />
        {opened ? null : <Entrance onOpen={() => useCurtain.setState({ open: true })} onGone={() => setOpened(true)} />}
      </View>
    </AppRoot>
  );
}
