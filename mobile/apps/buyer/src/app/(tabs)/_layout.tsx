import { Tabs } from 'expo-router';
import { House, Package, Search, ShoppingBag, UserRound, type LucideIcon } from '@remai/core/src/icons';
import { Pop, c, font } from '@remai/core';
import { useBagCount } from '../../lib/bag';

const icon = (I: LucideIcon) => ({ color, focused }: { color: unknown; focused: boolean }) => <Pop beat={focused}><I size={23} color={color as string} strokeWidth={focused ? 2.2 : 1.7} /></Pop>;

export default function TabsLayout() {
  const n = useBagCount();
  return (
    <Tabs screenOptions={{
      headerShown: false, tabBarActiveTintColor: c.goldLight, tabBarInactiveTintColor: '#A99CA0',
      tabBarStyle: { backgroundColor: c.box, borderTopWidth: 0, height: undefined, minHeight: 62 },
      tabBarLabelStyle: { fontFamily: font.medium, fontSize: 12, lineHeight: 18 },
      tabBarBadgeStyle: { backgroundColor: c.rose, color: '#FFF', fontFamily: font.bold, fontSize: 11 },
    }}>
      <Tabs.Screen name="index" options={{ title: 'الرئيسية', tabBarIcon: icon(House) }} />
      <Tabs.Screen name="shop" options={{ title: 'المتجر', tabBarIcon: icon(Search) }} />
      <Tabs.Screen name="bag" options={{ title: 'السلة', tabBarIcon: icon(ShoppingBag), tabBarBadge: n || undefined }} />
      <Tabs.Screen name="orders" options={{ title: 'طلباتي', tabBarIcon: icon(Package) }} />
      <Tabs.Screen name="account" options={{ title: 'حسابي', tabBarIcon: icon(UserRound) }} />
    </Tabs>
  );
}
