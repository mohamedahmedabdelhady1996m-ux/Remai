import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Bar, Button, Card, Chip, Failed, Field, Loading, Page, Txt, ask, c, notify, supabase, toNumber, type Zone, tr, say } from '@remai/core';
import { useAction, useZones } from '../../lib/data';

export default function Shipping() {
  const q = useZones();
  return <View style={{ flex: 1 }}><Bar back title={tr('أسعار الشحن', 'Shipping prices')} />{q.data ? <Form zones={q.data} /> : q.isError ? <Failed error={q.error} retry={() => q.refetch()} /> : <Loading />}</View>;
}
function Form({ zones }: { zones: Zone[] }) {
  const { busy, run } = useAction();
  const [rows, setRows] = useState(() => zones.map((z) => ({ id: z.id, name: z.name, fee: String(z.fee), active: z.active })));
  const [all, setAll] = useState('');
  const set = (id: number, d: object) => setRows((l) => l.map((r) => (r.id === id ? { ...r, ...d } : r)));
  const save = async () => {
    if (rows.some((r) => toNumber(r.fee) === null)) return notify(tr('فيه سعر مش مكتوب بالأرقام.', 'One of the prices is not a number.'), true);
    const changed = rows.filter((r) => { const z = zones.find((x) => x.id === r.id)!; return toNumber(r.fee) !== z.fee || r.active !== z.active; });
    const ok = await run(async () => {
      for (const r of changed) await ask(supabase.from('shipping_zones').update({ fee: toNumber(r.fee), active: r.active }).eq('id', r.id));
      await ask(supabase.from('store_settings').update({ shipping_reviewed: true }).eq('id', true));
    }, tr('أسعار الشحن اتحفظت', 'Shipping prices saved'));
    if (ok) router.back();
  };
  return (
    <Page footer={<Button title={tr('احفظ الأسعار', 'Save prices')} busy={busy} onPress={save} />}>
      <Card><View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-end' }}>
        <Field label={tr('سعر واحد لكل المحافظات', 'One price everywhere')} value={all} onChangeText={setAll} keyboardType="decimal-pad" style={{ flex: 1 }} />
        <Button kind="outline" title={tr('طبّقه', 'Apply')} disabled={toNumber(all) === null} onPress={() => setRows((l) => l.map((r) => ({ ...r, fee: all })))} />
      </View></Card>
      <Card>{rows.map((r) => (
        <View key={r.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Txt style={{ flex: 1 }} color={r.active ? c.ink : c.muted}>{say(r.name)}</Txt>
          <Field label="" accessibilityLabel={`${tr('شحن', 'Shipping:')} ${say(r.name)}`} value={r.fee} onChangeText={(t) => set(r.id, { fee: t })} editable={r.active} keyboardType="decimal-pad" style={{ width: 96 }} />
          <Chip title={r.active ? tr('بنوصّل', 'On') : tr('موقوف', 'Off')} on={r.active} onPress={() => set(r.id, { active: !r.active })} />
        </View>
      ))}</Card>
    </Page>
  );
}
