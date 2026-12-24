import { View } from 'react-native';
import { router } from 'expo-router';
import { Heart } from '@remai/core/src/icons';
import { Bar, Empty, Failed, Loading, Page } from '@remai/core';
import { Room } from '../components/room';
import { ProductCard } from '../components/product-card';
import { useCardWidth } from '../components/product-grid';
import { useWide } from '../lib/wide';
import { useBag } from '../lib/bag';
import { useProductsById } from '../lib/data';

export default function Liked() {
  const liked = useBag((s) => s.liked);
  const q = useProductsById(liked, 'liked');
  const cw = useCardWidth(), { wide } = useWide(), w = wide ? 202 : cw;
  const list = liked.map((id) => q.data?.find((p) => p.id === id)).filter((p) => !!p);
  return (
    <Room>
      <Bar back title="المفضلة" />
      <Page>
        {liked.length && q.isError ? <Failed error={q.error} retry={() => q.refetch()} /> : liked.length && !q.data ? <Loading />
          : list.length ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, rowGap: 20 }}>{list.map((p) => <ProductCard key={p.id} p={p} width={w} />)}</View>
            : <Empty icon={Heart} title="لسه ما اخترتيش مفضلة" text="دوسي على القلب في صفحة أي قطعة وهتلاقيها هنا." action="اتفرجي على المتجر" onAction={() => router.navigate('/shop')} />}
      </Page>
    </Room>
  );
}
