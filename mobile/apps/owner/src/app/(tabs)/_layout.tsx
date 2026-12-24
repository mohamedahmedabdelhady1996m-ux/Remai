import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ClipboardList, Ellipsis, Shirt, Store, Wallet, type LucideIcon } from '@remai/core/src/icons';
import { c, font } from '@remai/core';
import { useDashboard, useIsOwner } from '../../lib/data';

const icon = (I: LucideIcon) => ({ color }: { color: unknown }) => <I size={23} color={color as string} strokeWidth={1.8} />;
export default function TabsLayout() {
  const owner = useIsOwner(), { bottom } = useSafeAreaInsets();
  const fresh = useDashboard().data?.by_status.new;
  return (
    <Tabs screenOptions={{
      headerShown: false, tabBarActiveTintColor: c.goldLight, tabBarInactiveTintColor: '#A99CA0',
      tabBarStyle: { backgroundColor: c.box, borderTopWidth: 0, height: undefined, minHeight: 62 + bottom },
      tabBarLabelStyle: { fontFamily: font.medium, fontSize: 12, lineHeight: 18 },
      tabBarBadgeStyle: { backgroundColor: c.rose, color: '#FFF', fontFamily: font.bold, fontSize: 11 },
    }}>
      <Tabs.Screen name="index" options={{ title: 'المتجر', tabBarIcon: icon(Store) }} />
      <Tabs.Screen name="orders" options={{ title: 'الطلبات', tabBarIcon: icon(ClipboardList), tabBarBadge: fresh || undefined }} />
      <Tabs.Screen name="products" options={{ title: 'المنتجات', tabBarIcon: icon(Shirt) }} />
      <Tabs.Screen name="accounts" options={{ title: 'الحسابات', tabBarIcon: icon(Wallet), href: owner ? undefined : null }} />
      <Tabs.Screen name="more" options={{ title: 'المزيد', tabBarIcon: icon(Ellipsis) }} />
    </Tabs>
  );
}
