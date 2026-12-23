import { useState } from 'react';
import { Pressable, RefreshControl, View } from 'react-native';
import { router } from 'expo-router';
import { ChevronLeft } from '@remai/core/src/icons';
import { Bar, Card, DAYS, Failed, InstallHint, Loading, Page, Txt, c, money, num } from '@remai/core';
import { useDashboard, useIsOwner, useOpenPeriod, useProducts, useSettings, type Dashboard } from '../../lib/data';

export default function Today() {
  const q = useDashboard();
  const owner = useIsOwner();
  const d = q.data;
  return (
    <View style={{ flex: 1 }}>
      <Bar title="المتجر النهارده" />
      <Page refresh={<RefreshControl refreshing={q.isRefetching} onRefresh={() => void q.refetch()} tintColor={c.gold} />}>
        {!d ? q.isError ? <Failed error={q.error} retry={() => q.refetch()} /> : <Loading /> : <>
          <InstallHint />
          {owner ? <Setup /> : null}
          <Card style={{ gap: 0, paddingVertical: 4 }}>
            <Todo n={d.by_status.new ?? 0} text="طلب جديد مستني تأكيد" go={() => router.navigate({ pathname: '/orders', params: { status: 'new' } })} hot />
            <Todo n={d.by_status.confirmed ?? 0} text="طلب بيتجهّز" go={() => router.navigate({ pathname: '/orders', params: { status: 'confirmed' } })} />
            <Todo n={d.by_status.shipped ?? 0} text="طلب مع المندوب" go={() => router.navigate({ pathname: '/orders', params: { status: 'shipped' } })} />
            <Todo n={d.pending_returns} text="مرتجع مستني مراجعة" go={() => router.push('/returns')} hot last />
          </Card>
          {d.week ? <Week days={d.week} /> : null}
          {d.low_stock.length ? (
            <Card>
              <Txt v="heading">قرّب يخلص</Txt>
              {d.low_stock.map((v) => (
                <Pressable key={`${v.id}${v.size}${v.color}`} accessibilityRole="link" onPress={() => router.push(`/product/${v.id}`)} style={{ flexDirection: 'row', minHeight: 36, alignItems: 'center' }}>
                  <Txt style={{ flex: 1 }} numberOfLines={1}>{v.name}{[v.color, v.size].filter(Boolean).map((x) => `، ${x}`).join('')}</Txt>
                  <Txt v="strong" color={v.stock ? c.goldInk : c.rose}>{v.stock ? `فاضل ${v.stock}` : 'خلص'}</Txt>
                </Pressable>
              ))}
            </Card>
          ) : null}
          {d.top.length ? <Card><Txt v="heading">الأكثر طلباً في آخر 30 يوم</Txt>{d.top.map((t) => <View key={t.name} style={{ flexDirection: 'row' }}><Txt style={{ flex: 1 }}>{t.name}</Txt><Txt v="strong">{num(t.qty)} قطعة</Txt></View>)}</Card> : null}
        </>}
      </Page>
    </View>
  );
}

function Todo({ n, text, go, hot, last }: { n: number; text: string; go: () => void; hot?: boolean; last?: boolean }) {
  return (
    <Pressable accessibilityRole="link" onPress={go} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 60, gap: 14, borderBottomWidth: last ? 0 : 1, borderColor: c.line }}>
      <Txt v="number" color={n && hot ? c.rose : n ? c.ink : '#C9B9BB'} style={{ minWidth: 34, textAlign: 'center' }}>{n}</Txt>
      <Txt style={{ flex: 1 }} color={n ? c.ink : c.muted}>{text}</Txt><ChevronLeft size={18} color={c.muted} />
    </Pressable>
  );
}

function Week({ days }: { days: NonNullable<Dashboard['week']> }) {
  const [at, setAt] = useState(days.length - 1);
  const top = Math.max(...days.map((d) => d.total), 1);
  const name = (iso: string) => DAYS[new Date(`${iso}T12:00:00`).getDay()];
  const d = days[at];
  return (
    <Card>
      <Txt v="heading">طلبات الأسبوع</Txt>
      <View><Txt v="number">{money(d.total)}</Txt><Txt color={c.muted}>{at === days.length - 1 ? 'النهارده' : name(d.day)}، {d.orders} طلب</Txt></View>
      <View style={{ flexDirection: 'row', gap: 6, height: 132 }}>
        {days.map((x, i) => (
          <Pressable key={x.day} accessibilityRole="button" accessibilityLabel={`${name(x.day)}: ${money(x.total)}`} onPress={() => setAt(i)} style={{ flex: 1, justifyContent: 'flex-end', alignItems: 'center', gap: 4 }}>
            <View style={{ width: '72%', height: Math.max(3, (x.total / top) * 100), borderTopStartRadius: 6, borderTopEndRadius: 6, backgroundColor: i === at ? c.gold : '#E9D2B0' }} />
            <Txt v="small" color={i === at ? c.ink : c.muted} style={{ fontSize: 11 }} numberOfLines={1}>{name(x.day).replace('ال', '')}</Txt>
          </Pressable>
        ))}
      </View>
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
