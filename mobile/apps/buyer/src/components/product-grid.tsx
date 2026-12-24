import { useEffect, type ReactElement } from 'react';
import { FlatList, RefreshControl, View, useWindowDimensions } from 'react-native';
import { Failed, Loading, c, photo, type Product } from '@remai/core';
import { ambient } from '../lib/ambient';
import type { useProducts } from '../lib/data';
import { FeatureCard, ProductCard } from './product-card';

export const useCardWidth = () => (Math.min(useWindowDimensions().width, 560) - 16 * 2 - 12) / 2;

/** Laid out like a magazine: one photograph across the whole page, then two rows of pairs, and again. */
const rows = (list: Product[]) => {
  const out: Product[][] = [];
  for (let i = 0; i < list.length;) { const n = out.length % 3 === 0 ? 1 : 2; out.push(list.slice(i, i + n)); i += n; }
  return out;
};

export function ProductGrid({ query, header, empty }: { query: ReturnType<typeof useProducts>; header?: ReactElement; empty: ReactElement }) {
  const width = useCardWidth();
  const lead = query.data?.pages[0]?.[0];
  useEffect(() => { if (lead) ambient(photo(lead.images[0], true)); }, [lead]);
  return (
    <FlatList
      data={rows(query.data?.pages.flat() ?? [])} keyExtractor={(r) => r[0].id} style={{ backgroundColor: c.tissue }}
      renderItem={({ item: r, index }) => (index % 3 === 0 ? <FeatureCard p={r[0]} width={width * 2 + 44} /> : <View style={{ flexDirection: 'row', gap: 12, paddingHorizontal: 16 }}>{r.map((p) => <ProductCard key={p.id} p={p} width={width} />)}</View>)}
      contentContainerStyle={{ gap: 26, paddingBottom: 40 }}
      ListHeaderComponent={header} initialNumToRender={4} windowSize={7} keyboardShouldPersistTaps="handled"
      ListEmptyComponent={query.isError ? <Failed error={query.error} retry={() => query.refetch()} /> : query.isPending ? <Loading /> : empty}
      ListFooterComponent={query.isFetchingNextPage ? <Loading /> : undefined}
      onEndReachedThreshold={0.6} onEndReached={() => { if (query.hasNextPage && !query.isFetchingNextPage) query.fetchNextPage(); }}
      refreshControl={<RefreshControl refreshing={query.isRefetching && !query.isFetchingNextPage && !query.isPlaceholderData} onRefresh={() => void query.refetch()} tintColor={c.gold} colors={[c.goldInk]} />}
    />
  );
}
