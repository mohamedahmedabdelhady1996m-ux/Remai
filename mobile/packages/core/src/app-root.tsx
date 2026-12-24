import { useEffect, type ReactNode } from 'react';
import { I18nManager, Platform, View } from 'react-native';
import { QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import { Alexandria_200ExtraLight } from '@expo-google-fonts/alexandria/200ExtraLight';
import { Alexandria_300Light } from '@expo-google-fonts/alexandria/300Light';
import { Alexandria_400Regular } from '@expo-google-fonts/alexandria/400Regular';
import { Alexandria_500Medium } from '@expo-google-fonts/alexandria/500Medium';
import { Alexandria_700Bold } from '@expo-google-fonts/alexandria/700Bold';
import { queryClient } from './client';
import { Host, Rtl } from './ui';
import { c } from './theme';

SplashScreen.preventAutoHideAsync().catch(() => {});
if (Platform.OS !== 'web') { I18nManager.allowRTL(true); I18nManager.forceRTL(true); I18nManager.swapLeftAndRightInRTL(false); } // left and right mean the same as on the web

const base = Platform.OS === 'web' ? 'transparent' : c.box; // on the web the page behind shows until the app is ready

export function AppRoot({ children, ready = true }: { children: ReactNode; ready?: boolean }) {
  const [loaded, failed] = useFonts({ Alexandria_200ExtraLight, Alexandria_300Light, Alexandria_400Regular, Alexandria_500Medium, Alexandria_700Bold });
  const show = (loaded || !!failed) && ready;
  useEffect(() => { if (show) SplashScreen.hideAsync().catch(() => {}); }, [show]);
  return (
    <SafeAreaProvider style={{ backgroundColor: base }}>
      <QueryClientProvider client={queryClient}>
        <StatusBar style="light" />
        <Rtl style={{ width: '100%', maxWidth: Platform.OS === 'web' ? 560 : undefined, alignSelf: 'center' }}>{show ? <>{children}<Host /></> : <View style={{ flex: 1, backgroundColor: base }} />}</Rtl>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
