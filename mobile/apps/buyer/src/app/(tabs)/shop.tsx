import { useEffect, useState } from 'react';
import { TextInput, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { ArrowUpDown, Search, Sparkles, X } from '@remai/core/src/icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Chip, ChipRow, Empty, IconButton, Press, Txt, c, font, type Department } from '@remai/core';
import { understand } from '../../lib/understand';
import { ProductGrid } from '../../components/product-grid';
import { useWide } from '../../lib/wide';
import { useCategories, useDepartments, useProducts, type Filter } from '../../lib/data';

const SORT = { new: 'الأحدث', low: 'الأرخص', high: 'الأغلى' };
const IDEAS = ['شنطة تحت 1000', 'حاجة دهبي', 'فستان سهرة أحمر', 'أرخص عروض'];

export default function Shop() {
  const { top } = useSafeAreaInsets(), { wide, pad } = useWide();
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
  const got = understand(f.q ?? '').got;
  const reset = () => { setText(''); setF({ sort: 'new' }); };

  return (
    <View style={{ flex: 1 }}>
      <View style={{ backgroundColor: c.tissue, paddingTop: wide ? top + 34 : top + 10, paddingBottom: 12, paddingHorizontal: pad }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderColor: c.gold, paddingStart: 2 }}>
          <Search size={20} color={c.muted} />
          <TextInput value={text} onChangeText={setText} placeholder="جرّبي: فستان أحمر تحت 1500" placeholderTextColor={c.muted} accessibilityLabel="بحث" returnKeyType="search"
            style={{ flex: 1, minWidth: 0, minHeight: wide ? 64 : 46, paddingHorizontal: 10, fontFamily: wide ? font.light : font.title, fontSize: wide ? 32 : 18, color: c.ink, outlineStyle: 'none' } as object} />
          {text ? <IconButton icon={X} label="امسحي البحث" color={c.muted} size={18} onPress={() => setText('')} /> : null}
          <Press accessibilityRole="button" accessibilityLabel={`الترتيب: ${SORT[f.sort ?? 'new']}. اضغطي للتغيير`} onPress={() => setF({ ...f, sort: f.sort === 'low' ? 'high' : f.sort === 'high' ? 'new' : 'low' })} style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6, paddingStart: 8 }}>
            <ArrowUpDown size={16} color={c.accent} /><Txt color={c.accent}>{SORT[f.sort ?? 'new']}</Txt>
          </Press>
        </View>
      </View>
      <ProductGrid query={query}
        header={(
          <View style={{ gap: 10, paddingTop: 14, paddingHorizontal: pad - 16 }}>
            {got.length ? (
              <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginHorizontal: 16 }}>
                <Sparkles size={18} color={c.accent} /><Txt v="strong" color={c.accent}>بدوّر لك على</Txt>
                {got.map((g) => <View key={g} style={{ backgroundColor: c.roseTint, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 3 }}><Txt v="small" color={c.ink} style={{ fontFamily: font.medium }}>{g}</Txt></View>)}
              </View>
            ) : !text ? (
              <ChipRow>{IDEAS.map((x) => <Press key={x} accessibilityRole="button" onPress={() => setText(x)} style={{ minHeight: 40, borderRadius: 20, paddingHorizontal: 14, flexDirection: 'row', gap: 6, alignItems: 'center', borderWidth: 1, borderColor: c.line }}><Sparkles size={15} color={c.accent} /><Txt color={c.ink}>{x}</Txt></Press>)}</ChipRow>
            ) : null}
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
          </View>
        )}
        empty={<Empty icon={Search} title="مفيش قطع بالاختيارات دي" text="جرّبي كلمة تانية أو قسم مختلف." action="اعرضي كل القطع" onAction={reset} />} />
    </View>
  );
}
