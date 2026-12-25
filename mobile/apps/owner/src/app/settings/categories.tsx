import { useState } from 'react';
import { View } from 'react-native';
import { Bar, Button, Card, DEPARTMENTS, Failed, Field, Loading, Page, Sheet, Toggle, Txt, ask, c, supabase, type Department, tr, say } from '@remai/core';
import { useAction, useCategories, useShownCategories } from '../../lib/data';

export default function Categories() {
  const q = useCategories();
  const shown = useShownCategories().data;
  const { busy, run } = useAction();
  const [dep, setDep] = useState<Department | null>(null);
  const [name, setName] = useState('');
  const save = async () => { if (await run(() => ask(supabase.from('product_categories').insert({ department: dep, name: name.trim(), sort: 50 })), tr('القسم اتضاف', 'Category added'))) { setDep(null); setName(''); } };
  return (
    <View style={{ flex: 1 }}>
      <Bar back title={tr('الأقسام', 'Categories')} />
      <Page>
        <Txt color={c.muted}>{tr('القسم بيظهر للعملاء لوحده أول ما تحط فيه منتج، وبيختفي لما يفضى.', 'A category shows to customers once it has a product, and hides when it is empty.')}</Txt>
        {q.isError ? <Failed error={q.error} retry={() => q.refetch()} /> : !q.data ? <Loading /> : DEPARTMENTS.map((d) => (
          <Card key={d.key}><Txt v="heading">{d.name}</Txt>
            {q.data.filter((x) => x.department === d.key).map((x) => <Toggle key={x.id} label={say(x.name)} hint={x.active && shown && !shown.includes(x.id) ? tr('فاضي، فمش ظاهر للعملاء', 'Empty, so customers do not see it') : undefined} value={x.active} onChange={(v) => run(() => ask(supabase.from('product_categories').update({ active: v }).eq('id', x.id)), v ? 'القسم ظهر في المتجر' : 'القسم اختفى من المتجر')} />)}
            <Button kind="plain" title={tr(`ضيف قسم في ${d.name}`, `Add a category to ${d.name}`)} onPress={() => setDep(d.key)} />
          </Card>
        ))}
      </Page>
      <Sheet open={!!dep} onClose={() => setDep(null)} title={tr('قسم جديد', 'New category')}>
        <Field label={tr('اسم القسم', 'Category name')} value={name} onChangeText={setName} maxLength={40} />
        <Button title={tr('ضيف القسم', 'Add the category')} busy={busy} disabled={!name.trim()} onPress={save} />
      </Sheet>
    </View>
  );
}
