import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ClipboardList, Ellipsis, Shirt, Store, Wallet, type LucideIcon } from '@remai/core/src/icons';
import { c, font, tr } from '@remai/core';
import { useDashboard, useIsOwner } from '../../lib/data';

const icon = (I: LucideIcon) => ({ color }: { color: unknown }) => <I size={23} color={color as string} strokeWidth={1.8} />;
export default function TabsLayout() {
  const owner = useIsOwner(), { bottom } = useSafeAreaInsets();
  const fresh = useDashboard().data?.by_status.new;
  return (
    <Tabs screenOptions={{
      headerShown: false, sceneStyle: { backgroundColor: c.tissue }, tabBarActiveTintColor: c.accent, tabBarInactiveTintColor: c.muted,
      tabBarStyle: { backgroundColor: c.tissue, borderTopWidth: 1, borderTopColor: c.line, height: undefined, minHeight: 62 + bottom },
      tabBarLabelStyle: { fontFamily: font.medium, fontSize: 12, lineHeight: 18 },
      tabBarBadgeStyle: { backgroundColor: c.accent, color: '#FFF', fontFamily: font.bold, fontSize: 11 },
    }}>
      <Tabs.Screen name="index" options={{ title: tr('المتجر', 'Store'), tabBarIcon: icon(Store) }} />
      <Tabs.Screen name="orders" options={{ title: tr('الطلبات', 'Orders'), tabBarIcon: icon(ClipboardList), tabBarBadge: fresh || undefined }} />
      <Tabs.Screen name="products" options={{ title: tr('المنتجات', 'Products'), tabBarIcon: icon(Shirt) }} />
      <Tabs.Screen name="accounts" options={{ title: tr('الحسابات', 'Accounts'), tabBarIcon: icon(Wallet), href: owner ? undefined : null }} />
      <Tabs.Screen name="more" options={{ title: tr('المزيد', 'More'), tabBarIcon: icon(Ellipsis) }} />
    </Tabs>
  );
}
