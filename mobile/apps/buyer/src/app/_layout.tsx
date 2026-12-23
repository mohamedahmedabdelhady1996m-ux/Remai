import { Stack } from 'expo-router';
import { AppRoot, c } from '@remai/core';

export default function Layout() {
  return (
    <AppRoot>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.tissue } }} />
    </AppRoot>
  );
}
