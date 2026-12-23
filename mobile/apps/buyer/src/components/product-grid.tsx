import type { ReactElement } from 'react';
import { FlatList, RefreshControl, useWindowDimensions } from 'react-native';
import { Failed, Loading, c, type Product } from '@remai/core';
import type { useProducts } from '../lib/data';
import { ProductCard } from './product-card';

export const useCardWidth = () => (Math.min(useWindowDimensions().width, 560) - 16 * 2 - 12) / 2;

export function ProductGrid({ query, header, empty }: { query: ReturnType<typeof useProducts>; header?: ReactElement; empty: ReactElement }) {
  const width = useCardWidth();
  const list: Product[] = query.data?.pages.flat() ?? [];
  return (
    <FlatList
      data={list} keyExtractor={(p) => p.id} numColumns={2} style={{ backgroundColor: c.tissue }}
      renderItem={({ item }) => <ProductCard p={item} width={width} />}
      columnWrapperStyle={{ gap: 12, paddingHorizontal: 16 }} contentContainerStyle={{ gap: 20, paddingBottom: 32 }}
      ListHeaderComponent={header} initialNumToRender={6} windowSize={7} keyboardShouldPersistTaps="handled"
      ListEmptyComponent={query.isError ? <Failed error={query.error} retry={() => query.refetch()} /> : query.isPending ? <Loading /> : empty}
      ListFooterComponent={query.isFetchingNextPage ? <Loading /> : undefined}
      onEndReachedThreshold={0.6} onEndReached={() => { if (query.hasNextPage && !query.isFetchingNextPage) query.fetchNextPage(); }}
      refreshControl={<RefreshControl refreshing={query.isRefetching && !query.isFetchingNextPage && !query.isPlaceholderData} onRefresh={() => void query.refetch()} tintColor={c.gold} colors={[c.goldInk]} />}
    />
  );
}
