import type { ReactElement } from 'react';
import { FlatList, RefreshControl, TextInput, View } from 'react-native';
import type { InfiniteData, UseInfiniteQueryResult } from '@tanstack/react-query';
import { Search, X } from '@remai/core/src/icons';
import { Failed, IconButton, Loading, c, font, tr } from '@remai/core';

export function PagedList<T>({ query, render, id, header, empty }: { query: UseInfiniteQueryResult<InfiniteData<T[]>>; render: (x: T) => ReactElement; id: (x: T) => string; header?: ReactElement; empty: ReactElement }) {
  return (
    <FlatList data={query.data?.pages.flat() ?? []} keyExtractor={id} renderItem={({ item }) => <View style={{ paddingHorizontal: 16 }}>{render(item)}</View>}
      style={{ backgroundColor: c.tissue }} contentContainerStyle={{ gap: 10, paddingBottom: 96, paddingTop: 12 }} ListHeaderComponent={header} keyboardShouldPersistTaps="handled"
      ListEmptyComponent={query.isError ? <Failed error={query.error} retry={() => query.refetch()} /> : query.isPending ? <Loading /> : empty}
      ListFooterComponent={query.isFetchingNextPage ? <Loading /> : undefined}
      onEndReachedThreshold={0.6} onEndReached={() => { if (query.hasNextPage && !query.isFetchingNextPage) query.fetchNextPage(); }}
      refreshControl={<RefreshControl refreshing={query.isRefetching && !query.isFetchingNextPage} onRefresh={() => void query.refetch()} tintColor={c.gold} />} />
  );
}
export function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <View style={{ backgroundColor: c.tissue, paddingHorizontal: 16, paddingBottom: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: c.paper, borderRadius: 12, paddingStart: 14, minHeight: 46 }}>
        <Search size={19} color={c.muted} />
        <TextInput value={value} onChangeText={onChange} placeholder={placeholder} accessibilityLabel={tr('بحث', 'Search')} placeholderTextColor={c.muted} style={{ flex: 1, minWidth: 0, minHeight: 44, paddingHorizontal: 10, fontFamily: font.body, fontSize: 16, color: c.ink, outlineStyle: 'none' } as object} />
        {value ? <IconButton icon={X} label={tr('امسح البحث', 'Clear search')} size={18} color={c.muted} onPress={() => onChange('')} /> : null}
      </View>
    </View>
  );
}
