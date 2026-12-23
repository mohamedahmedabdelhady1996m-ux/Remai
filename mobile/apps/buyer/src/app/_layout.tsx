import { useState } from 'react';
import { View } from 'react-native';
import { Stack } from 'expo-router';
import { AppRoot, GiftBox, c } from '@remai/core';
import { FlyLayer } from '../components/fly';

export default function Layout() {
  const [opened, setOpened] = useState(false);
  return (
    <AppRoot>
      <View style={{ flex: 1 }}>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.tissue } }} />
        <FlyLayer />
        {opened ? null : <GiftBox mode="open" logo={require('../../assets/mark.png')} onGone={() => setOpened(true)} />}
      </View>
    </AppRoot>
  );
}
