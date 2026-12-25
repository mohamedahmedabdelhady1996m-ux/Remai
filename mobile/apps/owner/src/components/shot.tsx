import { useState } from 'react';
import { ActivityIndicator, Image, Pressable, View } from 'react-native';
import { Button, Chip, Sheet, Txt, c, notifyError } from '@remai/core';
import { TONES, hang, stage, type Cut, type Stand } from '../lib/studio';

/** A photo just added and not uploaded yet: as it was taken, and as it stands in the store's room. */
export type Shot = { key: string; uri: string; width: number; busy: boolean; plain: boolean; cut?: Cut; view?: string; tone: number; stand: Stand };
export const seen = (s: Shot) => (!s.plain && s.view) || s.uri;
export const paint = async (cut: Cut, tone = cut.tone, stand = cut.stand) => (await stage(cut, tone, stand)).toDataURL('image/jpeg', 0.94);
export const paintHung = async (uri: string, tone?: number) => (await hang(uri, tone)).toDataURL('image/jpeg', 0.94);

/** The background of one photo: the store's own colours, or the photo as it was. */
export function ShotSheet({ shot, first, onChange, onFirst, onClose }: { shot?: Shot; first: boolean; onChange: (d: Partial<Shot>) => void; onFirst: () => void; onClose: () => void }) {
  const [busy, setBusy] = useState(false);
  const wear = async (tone: number, stand: Stand) => {
    if (!shot?.cut || busy) return;
    setBusy(true);
    try { onChange({ view: await paint(shot.cut, tone, stand), tone, stand, plain: false }); } catch (e) { notifyError(e); }
    setBusy(false);
  };
  return (
    <Sheet open={!!shot} onClose={onClose} title="خلفية الصورة" footer={<Button title="تمام" onPress={onClose} />}>
      {shot ? <>
        <View style={{ alignSelf: 'center', borderRadius: 18, overflow: 'hidden', backgroundColor: c.line }}>
          <Image accessibilityLabel="شكل الصورة في المتجر" source={{ uri: seen(shot) }} resizeMode="cover" style={{ width: 255, height: 340 }} />
          {busy || shot.busy ? <View style={{ position: 'absolute', top: 12, start: 12, backgroundColor: 'rgba(255,250,248,.86)', borderRadius: 20, padding: 8 }}><ActivityIndicator color={c.accent} /></View> : null}
        </View>
        {shot.busy ? <Txt v="small" style={{ textAlign: 'center' }}>بنجهّز الخلفية. كمّل بيانات المنتج وهي هتخلص لوحدها.</Txt> : shot.cut ? <>
          {!shot.cut.sure ? <Txt v="small" style={{ textAlign: 'center' }}>القطعة مش واضحة كفاية عن اللي وراها، فحطينا الصورة كلها على خلفية المتجر.</Txt> : null}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 2 }}>
            {TONES.map((t, i) => { const on = !shot.plain && shot.tone === i; return (
              <Pressable key={t.name} accessibilityRole="button" accessibilityLabel={`خلفية ${t.name}`} accessibilityState={{ selected: on }} onPress={() => wear(i, shot.stand)} style={{ width: 38, height: 44, borderRadius: 19, paddingHorizontal: 3, paddingVertical: 6, borderWidth: 2, borderColor: on ? c.gold : 'transparent' }}>
                <View style={{ flex: 1, borderRadius: 14, backgroundColor: t.dot }} />
              </Pressable>
            ); })}
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 }}>
            {shot.cut.stand !== 'bust' ? <>
              <Chip title="على قاعدة" on={!shot.plain && shot.stand === 'obj'} onPress={() => wear(shot.tone, 'obj')} />
              <Chip title="على الأرض" on={!shot.plain && shot.stand === 'full'} onPress={() => wear(shot.tone, 'full')} />
            </> : null}
            <Chip title="الصورة الأصلية" on={shot.plain} onPress={() => onChange({ plain: true })} />
          </View>
        </> : shot.view ? <View style={{ alignItems: 'center' }}><Chip title={shot.plain ? 'رجّع خلفية المتجر' : 'الصورة الأصلية'} onPress={() => onChange({ plain: !shot.plain })} /></View>
          : <Txt v="small" style={{ textAlign: 'center' }}>الخلفية ماتغيرتش، والصورة هتترفع زي ما هي.</Txt>}
        {first ? null : <Button kind="outline" title="خلّيها الصورة الرئيسية" onPress={onFirst} />}
      </> : null}
    </Sheet>
  );
}
