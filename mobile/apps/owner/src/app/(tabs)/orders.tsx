import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { ClipboardList } from '@remai/core/src/icons';
import { Bar, Chip, ChipRow, Empty, STATUS_NAME, type OrderStatus, tr } from '@remai/core';
import { OrderCard } from '../../components/order-card';
import { PagedList, SearchBox } from '../../components/list';
import { useDashboard, useOrders } from '../../lib/data';

const TABS: (OrderStatus | 'all')[] = ['new', 'confirmed', 'shipped', 'delivered', 'cancelled', 'returned', 'all'];
export default function Orders() {
  const p = useLocalSearchParams<{ status?: OrderStatus }>();
  const [status, setStatus] = useState<OrderStatus | 'all'>(p.status ?? 'new');
  const [text, setText] = useState('');
  const [search, setSearch] = useState('');
  useEffect(() => { if (p.status) setStatus(p.status); }, [p.status]);
  useEffect(() => { const t = setTimeout(() => setSearch(text), 350); return () => clearTimeout(t); }, [text]);
  const q = useOrders(status, search);
  const n = useDashboard().data?.by_status ?? {};
  return (
    <View style={{ flex: 1 }}>
      <Bar title={tr('الطلبات', 'Orders')} />
      <SearchBox value={text} onChange={setText} placeholder={tr('رقم الطلب أو الموبايل أو الاسم', 'Order number, mobile or name')} />
      <PagedList query={q} id={(o) => String(o.id)} render={(o) => <OrderCard o={o} />}
        header={search ? undefined : <ChipRow>{TABS.map((s) => <Chip key={s} on={s === status} title={s === 'all' ? tr('الكل', 'All') : `${STATUS_NAME[s]}${n[s] ? ` ${n[s]}` : ''}`} onPress={() => setStatus(s)} />)}</ChipRow>}
        empty={<Empty icon={ClipboardList} title={search ? tr('مفيش طلب بالبيانات دي', 'No order matches this') : tr('مفيش طلبات هنا', 'No orders here')} text={search ? tr('جرّب رقم الموبايل كامل.', 'Try the full mobile number.') : undefined} />} />
    </View>
  );
}
