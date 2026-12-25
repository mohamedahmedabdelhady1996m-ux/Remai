import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { House, Package, Search, ShoppingBag, UserRound, type LucideIcon } from '@remai/core/src/icons';
import { Pop, c, font, tr } from '@remai/core';
import { useBagCount } from '../../lib/bag';
import { useWide } from '../../lib/wide';
import { useCurtain } from '../../lib/curtain';

const icon = (I: LucideIcon) => ({ color, focused }: { color: unknown; focused: boolean }) => <Pop beat={focused}><I size={23} color={color as string} strokeWidth={focused ? 1.9 : 1.4} /></Pop>;

export default function TabsLayout() {
  const n = useBagCount(), { wide } = useWide(), { bottom } = useSafeAreaInsets();
  const photo = useCurtain((s) => s.photo); // over a full-screen look the bar is only its icons
  return (
    <Tabs {...(wide ? { tabBar: () => null } : null)} screenOptions={({ route }) => { const bare = route.name === 'index' && photo; return {
      headerShown: false, sceneStyle: { backgroundColor: c.tissue }, tabBarActiveTintColor: c.accent, tabBarInactiveTintColor: bare ? c.ink : c.muted,
      tabBarStyle: { backgroundColor: bare ? 'transparent' : c.tissue, borderTopWidth: bare ? 0 : 1, borderTopColor: c.line, elevation: 0, ...(route.name === 'index' ? { position: 'absolute' as const, left: 0, right: 0, bottom: 0 } : null), height: undefined, minHeight: 62 + bottom },
      tabBarLabelStyle: { fontFamily: font.body, fontSize: 11, lineHeight: 17 },
      tabBarBadgeStyle: { backgroundColor: c.accent, color: c.onButton, fontFamily: font.bold, fontSize: 11 },
    }; }}>
      <Tabs.Screen name="index" options={{ title: tr('الرئيسية', 'Home'), tabBarIcon: icon(House) }} />
      <Tabs.Screen name="shop" options={{ title: tr('المتجر', 'Shop'), tabBarIcon: icon(Search) }} />
      <Tabs.Screen name="bag" options={{ title: tr('السلة', 'Bag'), tabBarIcon: icon(ShoppingBag), tabBarBadge: n || undefined }} />
      <Tabs.Screen name="orders" options={{ title: tr('طلباتي', 'Orders'), tabBarIcon: icon(Package) }} />
      <Tabs.Screen name="account" options={{ title: tr('حسابي', 'Account'), tabBarIcon: icon(UserRound) }} />
    </Tabs>
  );
}
