import { useEffect, type ReactNode } from 'react';
import { I18nManager, Platform, View } from 'react-native';
import { QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import { ArefRuqaa_700Bold } from '@expo-google-fonts/aref-ruqaa/700Bold';
import { IBMPlexSansArabic_400Regular } from '@expo-google-fonts/ibm-plex-sans-arabic/400Regular';
import { IBMPlexSansArabic_500Medium } from '@expo-google-fonts/ibm-plex-sans-arabic/500Medium';
import { IBMPlexSansArabic_700Bold } from '@expo-google-fonts/ibm-plex-sans-arabic/700Bold';
import { queryClient } from './client';
import { Host, Rtl } from './ui';
import { c } from './theme';

SplashScreen.preventAutoHideAsync().catch(() => {});
if (Platform.OS !== 'web') { I18nManager.allowRTL(true); I18nManager.forceRTL(true); }

export function AppRoot({ children, ready = true }: { children: ReactNode; ready?: boolean }) {
  const [loaded, failed] = useFonts({ ArefRuqaa_700Bold, IBMPlexSansArabic_400Regular, IBMPlexSansArabic_500Medium, IBMPlexSansArabic_700Bold });
  const show = (loaded || !!failed) && ready;
  useEffect(() => { if (show) SplashScreen.hideAsync().catch(() => {}); }, [show]);
  return (
    <SafeAreaProvider style={{ backgroundColor: c.box }}>
      <QueryClientProvider client={queryClient}>
        <StatusBar style="light" />
        <Rtl style={{ width: '100%', maxWidth: Platform.OS === 'web' ? 560 : undefined, alignSelf: 'center' }}>{show ? <>{children}<Host /></> : <View style={{ flex: 1, backgroundColor: c.box }} />}</Rtl>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
