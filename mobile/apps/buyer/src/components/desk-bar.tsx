import { Pressable, View } from 'react-native';
import { router, usePathname } from 'expo-router';
import { Image } from 'expo-image';
import { Heart, Search, ShoppingBag } from '@remai/core/src/icons';
import { IconButton, Pop, Txt, c, font } from '@remai/core';
import { useBagCount } from '../lib/bag';
import { useCurtain } from '../lib/curtain';
import { BAR } from '../lib/wide';

const LINKS = [['/', 'الرئيسية'], ['/shop', 'المتجر'], ['/orders', 'طلباتي'], ['/account', 'حسابي']] as const;

/** On a computer the way around is one line of words at the top of the window, on every page. */
export function DeskBar() {
  const path = usePathname(), n = useBagCount(), look = useCurtain((s) => s.photo), veil = useCurtain((s) => s.veil);
  const bare = (path === '/' && look) || path.startsWith('/product');
  if (veil) return null;
  return (
    <View accessibilityRole="header" pointerEvents={bare ? 'box-none' : 'auto'} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: BAR, zIndex: 15, flexDirection: 'row', alignItems: 'center', paddingHorizontal: '4%', gap: 40, backgroundColor: bare ? 'transparent' : c.tissue, borderBottomWidth: 1, borderColor: bare ? 'transparent' : c.line }}>
      <Pressable accessibilityRole="link" accessibilityLabel="ريماي، الرئيسية" onPress={() => router.navigate('/')}><Image {...({ dataSet: { mark: '' } } as object)} source={require('../../assets/mark-small.webp')} contentFit="contain" style={{ width: 74, height: 56 }} /></Pressable>
      <View style={{ flexDirection: 'row', gap: 34 }}>
        {LINKS.map(([to, name]) => {
          const on = to === '/' ? path === '/' : path.startsWith(to);
          return (
            <Pressable key={to} accessibilityRole="link" onPress={() => router.navigate(to)} style={{ minHeight: 44, justifyContent: 'center' }}>
              <Txt color={on ? c.accent : '#FFF'} style={{ fontFamily: on ? font.medium : font.body, fontSize: 16, lineHeight: 28 }}>{name}</Txt>
              <View style={{ height: 1.5, borderRadius: 1, backgroundColor: on ? c.accent : 'transparent' }} />
            </Pressable>
          );
        })}
      </View>
      <View style={{ flex: 1 }} pointerEvents="none" />
      <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
        <IconButton icon={Search} label="دوّري" size={22} color="#FFF" onPress={() => router.navigate('/shop')} />
        <IconButton icon={Heart} label="المفضلة" size={22} color="#FFF" onPress={() => router.navigate('/liked')} />
        <Pressable accessibilityRole="button" accessibilityLabel={`السلة، فيها ${n}`} onPress={() => router.navigate('/bag')}>
          <Pop beat={n}>
            <View style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><ShoppingBag size={22} color="#FFF" strokeWidth={1.6} /></View>
            {n ? <View style={{ position: 'absolute', top: 2, right: 0, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: c.velvet, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 }}><Txt style={{ fontFamily: font.medium, fontSize: 11, lineHeight: 17 }} color="#FFF">{n}</Txt></View> : null}
          </Pop>
        </Pressable>
      </View>
    </View>
  );
}
