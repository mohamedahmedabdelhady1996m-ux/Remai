import { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Image } from 'expo-image';
import { ChevronLeft } from '@remai/core/src/icons';
import { Card, DAYS, Failed, Grow, InstallHint, Loading, Press, Txt, c, money, num, satin, useCount } from '@remai/core';
import { Room } from '../../components/room';
import { Thumbs } from '../../components/thumbs';
import { useDashboard, useIsOwner, useOpenPeriod, useOrders, useProducts, useSettings, type Dashboard } from '../../lib/data';

const toOrders = (status: string) => router.navigate({ pathname: '/orders', params: { status } });

export default function Today() {
  const q = useDashboard();
  const owner = useIsOwner();
  const { top } = useSafeAreaInsets();
  const d = q.data;
  return (
    <Room><ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 40 }} refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => void q.refetch()} tintColor={c.gold} />}>
      <View style={{ paddingTop: top + 18, paddingHorizontal: 20, paddingBottom: 12, minHeight: 210 }}>
        {d?.week ? <Week days={d.week} /> : <Txt v="title" color="#FFF">المتجر النهارده</Txt>}
      </View>
      {!d ? q.isError ? <Failed error={q.error} retry={() => q.refetch()} /> : <Loading /> : (
        <View style={{ padding: 16, gap: 16 }}>
          <Waiting n={d.by_status.new ?? 0} />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Tile n={d.by_status.confirmed ?? 0} text="بيتجهّز" go={() => toOrders('confirmed')} />
            <Tile n={d.by_status.shipped ?? 0} text="مع المندوب" go={() => toOrders('shipped')} />
            <Tile n={d.pending_returns} text="مرتجعات" go={() => router.push('/returns')} hot />
          </View>
          <InstallHint />
          {owner ? <Setup /> : null}
          {d.low_stock.length ? (
            <Card>
              <Txt v="heading">قرّب يخلص</Txt>
              {d.low_stock.map((v) => (
                <Pressable key={`${v.id}${v.size}${v.color}`} accessibilityRole="link" onPress={() => router.push(`/product/${v.id}`)} style={{ flexDirection: 'row', minHeight: 40, alignItems: 'center' }}>
                  <Txt style={{ flex: 1 }} numberOfLines={1}>{v.name}{[v.color, v.size].filter(Boolean).map((x) => `، ${x}`).join('')}</Txt>
                  <Txt v="strong" color={v.stock ? c.goldInk : c.rose}>{v.stock ? `فاضل ${v.stock}` : 'خلص'}</Txt>
                </Pressable>
              ))}
            </Card>
          ) : null}
          {d.top.length ? <Top rows={d.top} /> : null}
        </View>
      )}
    </ScrollView></Room>
  );
}

/** The one thing to do first: orders nobody has answered yet. */
function Waiting({ n }: { n: number }) {
  const orders = useOrders('new', '').data?.pages[0] ?? [];
  if (!n) return <Card style={{ alignItems: 'center', paddingVertical: 22 }}><Txt v="heading">مفيش طلبات مستنية</Txt><Txt color={c.muted}>أي طلب جديد هيظهر هنا أول ما يوصل.</Txt></Card>;
  return (
    <Press accessibilityRole="link" accessibilityLabel={`${n} طلب جديد مستني تأكيد`} onPress={() => toOrders('new')} style={{ borderRadius: 20, overflow: 'hidden', boxShadow: '0 14px 34px rgba(0,0,0,0.45)' }}>
      <LinearGradient colors={['#F9E3AE', '#EBC57C', '#D9A552']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ padding: 18, gap: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <Txt v="hero" color={c.box} style={{ fontSize: 50, lineHeight: 66 }}>{num(n)}</Txt>
          <View style={{ flex: 1 }}>
            <Txt v="heading" color={c.box}>{n === 1 ? 'طلب جديد مستني تأكيدك' : 'طلبات جديدة مستنية تأكيدك'}</Txt>
            <Txt numberOfLines={1} color="#3C2708">{orders.slice(0, 3).map((o) => o.customer_name).join('، ')}</Txt>
          </View>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Thumbs items={orders.flatMap((o) => o.shop_order_items)} max={5} size={50} edge="#EBC57C" />
          <ChevronLeft size={24} color={c.box} />
        </View>
      </LinearGradient>
    </Press>
  );
}

function Tile({ n, text, go, hot }: { n: number; text: string; go: () => void; hot?: boolean }) {
  return (
    <Press accessibilityRole="link" accessibilityLabel={`${n} ${text}`} onPress={go} style={{ flex: 1, backgroundColor: c.paper, borderRadius: 16, paddingVertical: 12, alignItems: 'center' }}>
      <Txt v="number" color={!n ? c.muted : hot ? c.rose : c.ink}>{num(n)}</Txt>
      <Txt v="small" color={c.ink}>{text}</Txt>
    </Press>
  );
}

function Week({ days }: { days: NonNullable<Dashboard['week']> }) {
  const [at, setAt] = useState(days.length - 1);
  const top = Math.max(...days.map((d) => d.total), 1);
  const name = (iso: string) => DAYS[new Date(`${iso}T12:00:00`).getDay()];
  const d = days[at];
  const total = useCount(d.total);
  return (
    <View style={{ gap: 18 }}>
      <View>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Txt v="heading" color="#FFF" style={{ flex: 1 }}>{at === days.length - 1 ? 'طلبات النهارده' : `طلبات ${name(d.day)}`}</Txt>
          <Image source={require('../../../assets/mark.webp')} accessibilityLabel="ريماي" contentFit="contain" style={{ width: 60, height: 46 }} />
        </View>
        <Txt v="number" color={c.goldLight} style={{ fontSize: 40, lineHeight: 54 }}>{money(total)}</Txt>
        <Txt color={c.muted}>{d.orders ? `${num(d.orders)} طلب` : 'لسه مفيش طلبات'}</Txt>
      </View>
      <View style={{ flexDirection: 'row', gap: 8, height: 118 }}>
        {days.map((x, i) => (
          <Pressable key={x.day} accessibilityRole="button" accessibilityState={{ selected: i === at }} accessibilityLabel={`${name(x.day)}: ${money(x.total)}`} onPress={() => setAt(i)} style={{ flex: 1, justifyContent: 'flex-end', alignItems: 'center', gap: 5 }}>
            <Grow i={i} style={{ width: '78%', height: Math.max(4, (x.total / top) * 88), borderTopStartRadius: 7, borderTopEndRadius: 7, overflow: 'hidden', backgroundColor: 'rgba(233,200,142,0.22)' }}>
              {i === at ? <LinearGradient colors={satin} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1 }} /> : null}
            </Grow>
            <Txt v="small" color={i === at ? c.goldLight : c.muted} style={{ fontSize: 11 }} numberOfLines={1}>{name(x.day).replace('ال', '')}</Txt>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function Top({ rows }: { rows: Dashboard['top'] }) {
  return (
    <Card style={{ gap: 12 }}>
      <Txt v="heading">الأكثر طلباً في آخر 30 يوم</Txt>
      {rows.map((t, i) => (
        <View key={t.name} style={{ gap: 5 }}>
          <View style={{ flexDirection: 'row' }}><Txt style={{ flex: 1 }} numberOfLines={1}>{t.name}</Txt><Txt v="strong">{num(t.qty)} قطعة</Txt></View>
          <Grow across i={i} style={{ height: 5, borderRadius: 3, backgroundColor: c.gold, width: `${(t.qty / rows[0].qty) * 100}%`, alignSelf: 'flex-start' }} />
        </View>
      ))}
    </Card>
  );
}

/** Shown until the store can take its first order. */
function Setup() {
  const s = useSettings().data;
  const products = useProducts('', 'all').data?.pages[0];
  const books = useOpenPeriod().data;
  if (!s || !products) return null;
  const left = [
    !s.shipping_reviewed && { t: 'حدد سعر الشحن لكل محافظة', x: 'دلوقتي كل المحافظات شحنها مجاني.', go: '/settings/shipping' },
    !s.whatsapp && { t: 'ضيف رقم واتساب المتجر', x: 'العميلة بتكلمك عليه من صفحة طلبها.', go: '/settings/store' },
    !products.length && { t: 'ضيف أول منتج', x: 'صورة وسعر ومقاسات وكمية.', go: '/product/new' },
    !!books?.uncosted_pieces && { t: 'اكتب تكلفة المنتجات', x: `${books.uncosted_pieces} قطعة اتباعت من غير تكلفة، فالربح ظاهر أعلى من الحقيقي.`, go: '/products' },
  ].filter((x) => !!x);
  if (!left.length) return null;
  return (
    <Card style={{ backgroundColor: c.goldTint, gap: 0 }}>
      <Txt v="heading">قبل ما تبدأ</Txt>
      {left.map((l) => <Pressable key={l.t} accessibilityRole="link" onPress={() => router.push(l.go)} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 60 }}><View style={{ flex: 1 }}><Txt v="strong">{l.t}</Txt><Txt v="small">{l.x}</Txt></View><ChevronLeft size={18} color={c.goldInk} /></Pressable>)}
    </Card>
  );
}
