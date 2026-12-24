import { useState } from 'react';
import { View } from 'react-native';
import { Bar, Button, Card, DEPARTMENTS, Failed, Field, Loading, Page, Sheet, Toggle, Txt, ask, c, supabase, type Department } from '@remai/core';
import { useAction, useCategories, useShownCategories } from '../../lib/data';

export default function Categories() {
  const q = useCategories();
  const shown = useShownCategories().data;
  const { busy, run } = useAction();
  const [dep, setDep] = useState<Department | null>(null);
  const [name, setName] = useState('');
  const save = async () => { if (await run(() => ask(supabase.from('product_categories').insert({ department: dep, name: name.trim(), sort: 50 })), 'القسم اتضاف')) { setDep(null); setName(''); } };
  return (
    <View style={{ flex: 1 }}>
      <Bar back title="الأقسام" />
      <Page>
        <Txt color={c.muted}>القسم بيظهر للعملاء لوحده أول ما تحط فيه منتج، وبيختفي لما يفضى.</Txt>
        {q.isError ? <Failed error={q.error} retry={() => q.refetch()} /> : !q.data ? <Loading /> : DEPARTMENTS.map((d) => (
          <Card key={d.key}><Txt v="heading">{d.name}</Txt>
            {q.data.filter((x) => x.department === d.key).map((x) => <Toggle key={x.id} label={x.name} hint={x.active && shown && !shown.includes(x.id) ? 'فاضي، فمش ظاهر للعملاء' : undefined} value={x.active} onChange={(v) => run(() => ask(supabase.from('product_categories').update({ active: v }).eq('id', x.id)), v ? 'القسم ظهر في المتجر' : 'القسم اختفى من المتجر')} />)}
            <Button kind="plain" title={`ضيف قسم في ${d.name}`} onPress={() => setDep(d.key)} />
          </Card>
        ))}
      </Page>
      <Sheet open={!!dep} onClose={() => setDep(null)} title="قسم جديد">
        <Field label="اسم القسم" value={name} onChangeText={setName} maxLength={40} />
        <Button title="ضيف القسم" busy={busy} disabled={!name.trim()} onPress={save} />
      </Sheet>
    </View>
  );
}
