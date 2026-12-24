import { useEffect, type ReactElement } from 'react';
import { FlatList, RefreshControl, View } from 'react-native';
import { Failed, Loading, c, photo, type Product } from '@remai/core';
import { ambient } from '../lib/ambient';
import type { useProducts } from '../lib/data';
import { useWide } from '../lib/wide';
import { FeatureCard, ProductCard } from './product-card';

/** Two pieces side by side on a phone, four on a computer. */
export const useCardWidth = () => { const { wide, W, pad, gap } = useWide(); return wide ? Math.floor((W - 16 - pad * 2 - gap * 3) / 4) : (Math.min(W, 560) - 16 * 2 - 12) / 2; };

/** Laid out like a magazine: one photograph across the whole page, then two rows of pairs, and again. */
const rows = (list: Product[], wide: boolean) => {
  const out: Product[][] = [];
  for (let i = 0; i < list.length;) { const n = wide ? (out.length % 2 ? 4 : 5) : out.length % 3 === 0 ? 1 : 2; out.push(list.slice(i, i + n)); i += n; }
  return out;
};

export function ProductGrid({ query, header, empty }: { query: ReturnType<typeof useProducts>; header?: ReactElement; empty: ReactElement }) {
  const width = useCardWidth(), { wide, pad, gap } = useWide();
  const lead = query.data?.pages[0]?.[0];
  useEffect(() => { if (lead) ambient(photo(lead.images[0], true)); }, [lead]);
  return (
    <FlatList
      data={rows(query.data?.pages.flat() ?? [], wide)} keyExtractor={(r) => r[0].id} style={{ backgroundColor: c.tissue }}
      renderItem={({ item: r, index }) => (wide ? <Spread list={r} big={index % 2 === 0} left={index % 4 === 0} width={width} pad={pad} gap={gap} /> : index % 3 === 0 ? <FeatureCard p={r[0]} width={width * 2 + 44} /> : <View style={{ flexDirection: 'row', gap: 12, paddingHorizontal: 16 }}>{r.map((p) => <ProductCard key={p.id} p={p} width={width} />)}</View>)}
      contentContainerStyle={{ gap: wide ? 44 : 26, paddingBottom: wide ? 80 : 40 }}
      ListHeaderComponent={header} initialNumToRender={4} windowSize={7} keyboardShouldPersistTaps="handled"
      ListEmptyComponent={query.isError ? <Failed error={query.error} retry={() => query.refetch()} /> : query.isPending ? <Loading /> : empty}
      ListFooterComponent={query.isFetchingNextPage ? <Loading /> : undefined}
      onEndReachedThreshold={0.6} onEndReached={() => { if (query.hasNextPage && !query.isFetchingNextPage) query.fetchNextPage(); }}
      refreshControl={<RefreshControl refreshing={query.isRefetching && !query.isFetchingNextPage && !query.isPlaceholderData} onRefresh={() => void query.refetch()} tintColor={c.gold} colors={[c.goldInk]} />}
    />
  );
}

/** A row on a computer: one large photograph beside four pieces, on this side and then on that, with a row of four between. */
function Spread({ list, big, left, width, pad, gap }: { list: Product[]; big: boolean; left: boolean; width: number; pad: number; gap: number }) {
  const cards = (l: Product[]) => l.map((p) => <ProductCard key={p.id} p={p} width={width} />);
  if (!big || list.length < 5) return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap, rowGap: 36, paddingHorizontal: pad }}>{cards(list)}</View>;
  return (
    <View style={{ flexDirection: left ? 'row' : 'row-reverse', gap, paddingHorizontal: pad }}>
      <FeatureCard p={list[0]} width={width * 2 + gap} height={2 * (Math.round(width * 1.34) + 56) + 36} />
      <View style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap, rowGap: 36 }}>{cards(list.slice(1))}</View>
    </View>
  );
}
