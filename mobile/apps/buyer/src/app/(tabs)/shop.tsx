import { useEffect, useState } from 'react';
import { TextInput, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Search, X } from '@remai/core/src/icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Chip, ChipRow, Empty, IconButton, c, font, type Department } from '@remai/core';
import { ProductGrid } from '../../components/product-grid';
import { useCategories, useDepartments, useProducts, type Filter } from '../../lib/data';

export default function Shop() {
  const { top } = useSafeAreaInsets();
  const params = useLocalSearchParams<{ department?: Department; offers?: string; t?: string }>();
  const [f, setF] = useState<Filter>({ sort: 'new' });
  const [text, setText] = useState('');
  const cats = useCategories().data ?? [];
  const departments = useDepartments();
  const offers = useProducts({ offers: true }).data?.pages[0]?.length;
  useEffect(() => { // arriving from a button on the home page
    if (params.t) { setText(''); setF({ sort: 'new', department: params.department, offers: params.offers === '1' }); }
  }, [params.t, params.department, params.offers]);
  useEffect(() => { const t = setTimeout(() => setF((x) => ({ ...x, q: text })), 350); return () => clearTimeout(t); }, [text]);
  const query = useProducts(f);
  const reset = () => { setText(''); setF({ sort: 'new' }); };

  return (
    <View style={{ flex: 1 }}>
      <View style={{ backgroundColor: c.box, paddingTop: top + 10, paddingBottom: 12, paddingHorizontal: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: c.paper, borderRadius: 12, paddingStart: 14 }}>
          <Search size={20} color={c.muted} />
          <TextInput value={text} onChangeText={setText} placeholder="دوّري على فستان، شنطة، خاتم" placeholderTextColor={c.muted} accessibilityLabel="بحث" returnKeyType="search"
            style={{ flex: 1, minWidth: 0, minHeight: 46, paddingHorizontal: 10, fontFamily: font.body, fontSize: 16, color: c.ink, outlineStyle: 'none' } as object} />
          {text ? <IconButton icon={X} label="امسحي البحث" color={c.muted} size={18} onPress={() => setText('')} /> : <View style={{ height: 44 }} />}
        </View>
      </View>
      <ProductGrid query={query}
        header={(
          <View style={{ gap: 10, paddingTop: 14 }}>
            <ChipRow>
              <Chip title="الكل" on={!f.department && !f.offers} onPress={() => setF({ sort: f.sort, q: f.q })} />
              {departments.map((d) => <Chip key={d.key} title={d.name} on={f.department === d.key} onPress={() => setF({ sort: f.sort, q: f.q, department: d.key })} />)}
              {offers || f.offers ? <Chip title="عروض" on={!!f.offers} onPress={() => setF({ sort: f.sort, q: f.q, offers: true })} /> : null}
            </ChipRow>
            {f.department ? (
              <ChipRow>{cats.filter((x) => x.department === f.department).map((x) => (
                <Chip key={x.id} title={x.name} on={f.category === x.id} onPress={() => setF({ ...f, category: f.category === x.id ? undefined : x.id })} />
              ))}</ChipRow>
            ) : null}
            <ChipRow>
              {([['new', 'الأحدث'], ['low', 'الأرخص أولاً'], ['high', 'الأغلى أولاً']] as const).map(([k, n]) => <Chip key={k} title={n} on={f.sort === k} onPress={() => setF({ ...f, sort: k })} />)}
            </ChipRow>
          </View>
        )}
        empty={<Empty icon={Search} title="مفيش قطع بالاختيارات دي" text="جرّبي كلمة تانية أو قسم مختلف." action="اعرضي كل القطع" onAction={reset} />} />
    </View>
  );
}
