import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Check } from '@remai/core/src/icons';
import { Button, Press, Sheet, Txt, c, font, money, notify, tick, type Product } from '@remai/core';
import { useBag } from '../lib/bag';
import { SWATCH, mySize, onSale, sizesOf, useSizes, worldOf } from '../lib/world';
import { flyToBag } from './fly';
import { Piece } from './stage';

type Pick = { on: boolean; size: string; color: string };
const colors = (p: Product) => [...new Set(onSale(p).map((v) => v.color).filter(Boolean))];
const has = (p: Product, color: string, size: string) => onSale(p).some((v) => v.color === color && v.size === size);
/** Her usual size, or the only one there is, when the colour comes in it. */
const sizeIn = (p: Product, color: string, want: string) => { const all = sizesOf(p), size = all.length === 1 ? all[0] : want; return size && has(p, color, size) ? size : ''; };
const start = (p: Product, mine: Record<string, string>, want?: string): Pick => { const all = colors(p), color = want && all.includes(want) ? want : all[0] ?? ''; return { on: true, color, size: sizeIn(p, color, mySize(p, mine)) }; };
const needsSize = (p: Product, k: Pick) => k.on && sizesOf(p).length > 0 && !k.size;

/** Puts the whole look in the bag. Every price and stock count is checked again by the store at checkout. */
function take(list: Product[], picks: Record<string, Pick>) {
  const got = list.flatMap((p) => { const v = picks[p.id].on ? onSale(p).find((x) => x.size === picks[p.id].size && x.color === picks[p.id].color) : undefined; return v ? [{ p, v }] : []; });
  if (!got.length) return notify('القطع دي خلصت. جرّبي طلّة تانية.', true);
  for (const { p, v } of got) { useBag.getState().add({ variantId: v.id, productId: p.id, qty: 1 }, v.stock); if (sizesOf(p).length > 1) useSizes.getState().keep(p, v.size); }
  flyToBag(got.map((x) => x.p), got.length > 1 ? '' : [got[0].v.color, got[0].v.size].filter(Boolean).join('، '));
}

/** One tap when her sizes are already known; otherwise a short sheet asks only for what is missing. */
export function useTakeLook(list: Product[], color?: string) {
  const mine = useSizes((s) => s.mine);
  const [open, setOpen] = useState(false);
  const go = () => {
    const picks = Object.fromEntries(list.map((p, i) => [p.id, start(p, mine, i ? undefined : color)]));
    if (list.some((p) => needsSize(p, picks[p.id]))) setOpen(true); else take(list, picks);
  };
  return { go, choose: () => setOpen(true), sheet: open ? <LookSheet list={list} color={color} close={() => setOpen(false)} /> : null };
}

function LookSheet({ list, color, close }: { list: Product[]; color?: string; close: () => void }) {
  const mine = useSizes((s) => s.mine);
  const [picks, setPicks] = useState(() => Object.fromEntries(list.map((p, i) => [p.id, start(p, mine, i ? undefined : color)])));
  const set = (id: string, k: Partial<Pick>) => { tick(); setPicks((s) => ({ ...s, [id]: { ...s[id], ...k } })); };
  const chosen = list.filter((p) => picks[p.id].on);
  const missing = chosen.find((p) => needsSize(p, picks[p.id]));
  const total = chosen.reduce((n, p) => n + p.price, 0);
  return (
    <Sheet open onClose={close} title="الطلّة كاملة" footer={<Button title={!chosen.length ? 'اختاري قطعة على الأقل' : missing ? `اختاري مقاس ${missing.name.split(' ')[0]}` : `ضيفي للسلة، ${money(total)}`} disabled={!chosen.length || !!missing} onPress={() => { close(); take(list, picks); }} />}>
      {list.map((p) => {
        const k = picks[p.id], w = worldOf(p), sizes = sizesOf(p), shades = colors(p);
        return (
          <View key={p.id} style={{ flexDirection: 'row', gap: 14, alignItems: 'center', opacity: k.on ? 1 : 0.5 }}>
            <View style={{ width: 84, height: 100, borderRadius: 22, backgroundColor: w.bg, alignItems: 'center', justifyContent: 'center' }}><Piece p={p} w={74} h={88} /></View>
            <View style={{ flex: 1, gap: 6 }}>
              <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                <View style={{ flex: 1 }}><Txt v="strong" numberOfLines={1}>{p.name}</Txt><Txt color={c.muted}>{money(p.price)}</Txt></View>
                <Pressable accessibilityRole="checkbox" accessibilityLabel={`خدي ${p.name}`} accessibilityState={{ checked: k.on }} aria-checked={k.on} hitSlop={8} onPress={() => set(p.id, { on: !k.on })}
                  style={{ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: k.on ? c.velvet : c.paper, borderWidth: 2, borderColor: k.on ? c.velvet : c.line }}>{k.on ? <Check size={18} color="#FFF" strokeWidth={3} /> : null}</Pressable>
              </View>
              {shades.length > 1 && k.on ? (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  {shades.map((x) => <Press key={x} accessibilityRole="button" accessibilityLabel={`لون ${x}`} accessibilityState={{ selected: x === k.color }} onPress={() => set(p.id, { color: x, size: sizeIn(p, x, k.size) })}
                    style={{ height: 40, borderRadius: 20, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: x === k.color ? 2 : 1, borderColor: x === k.color ? c.ink : c.line }}>
                    {SWATCH[x] ? <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: SWATCH[x], borderWidth: 1, borderColor: 'rgba(0,0,0,0.12)' }} /> : null}<Txt v="small" color={c.ink}>{x}</Txt></Press>)}
                </View>
              ) : null}
              {sizes.length > 1 && k.on ? (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                  {sizes.map((x) => {
                    const on = x === k.size, off = !has(p, k.color, x);
                    return <Press key={x} accessibilityRole="button" accessibilityLabel={`مقاس ${x}`} accessibilityState={{ selected: on, disabled: off }} disabled={off} onPress={() => set(p.id, { size: x })}
                      style={{ minWidth: 46, height: 44, borderRadius: 22, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.ink : c.tissue, opacity: off ? 0.4 : 1 }}><Txt color={on ? '#FFF' : c.ink} style={{ fontFamily: font.bold, textDecorationLine: off ? 'line-through' : 'none' }}>{x}</Txt></Press>;
                  })}
                </ScrollView>
              ) : null}
            </View>
          </View>
        );
      })}
    </Sheet>
  );
}
