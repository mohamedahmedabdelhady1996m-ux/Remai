import { useEffect, type ReactNode } from 'react';
import { I18nManager, Platform, View } from 'react-native';
import { QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ShellInsets } from './shell';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useLetters } from './fonts';
import { queryClient } from './client';
import { Host, Rtl } from './ui';
import { c } from './theme';

SplashScreen.preventAutoHideAsync().catch(() => {});
if (Platform.OS !== 'web') { I18nManager.allowRTL(true); I18nManager.forceRTL(true); I18nManager.swapLeftAndRightInRTL(false); } // left and right mean the same as on the web

const base = Platform.OS === 'web' ? 'transparent' : c.box; // on the web the page behind shows until the app is ready

/** `wide`: on a computer this app takes the whole window. Otherwise it keeps to one column there. */
export function AppRoot({ children, ready = true, wide }: { children: ReactNode; ready?: boolean; wide?: boolean }) {
  const letters = useLetters(), show = letters && ready;
  useEffect(() => { if (show) SplashScreen.hideAsync().catch(() => {}); }, [show]);
  return (
    <SafeAreaProvider style={{ backgroundColor: base }}><ShellInsets>
      <QueryClientProvider client={queryClient}>
        <StatusBar style="light" />
        <Rtl style={{ width: '100%', maxWidth: Platform.OS === 'web' && !wide ? 560 : undefined, alignSelf: 'center' }}>{show ? <>{children}<Host /></> : <View style={{ flex: 1, backgroundColor: base }} />}</Rtl>
      </QueryClientProvider>
    </ShellInsets></SafeAreaProvider>
  );
}
