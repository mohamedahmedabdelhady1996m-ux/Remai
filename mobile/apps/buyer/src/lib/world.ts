import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Product, Variant } from '@remai/core';
import type { Shelf } from './data';

export const SWATCH: Record<string, string> = {
  'أسود': '#17110F', 'أبيض': '#FFFFFF', 'أوف وايت': '#F4EDE0', 'بيج': '#D9C3A0', 'كحلي': '#1F2A4A', 'أزرق': '#2F5FA8', 'لبني': '#A9CDE8', 'أحمر': '#B3202A', 'نبيتي': '#6B1730',
  'بمبي': '#EDB1BC', 'وردي': '#EDB1BC', 'روز': '#D98C96', 'أخضر': '#2F6B4A', 'زيتي': '#5F6334', 'تركواز': '#2B7F80', 'بني': '#6B432A', 'جملي': '#B98149', 'رمادي': '#8C8A8C', 'موف': '#8D6AA6', 'أصفر': '#E3B93C', 'برتقالي': '#DD7A35', 'دهبي': '#D3A24C', 'فضي': '#C3C6CB',
};

/** The silk that goes with a colour: the back of the sheet, and what glows at its edge. */
const SILK: Record<string, string> = {
  'نبيتي': '#A5153F', 'أحمر': '#A5153F', 'بيج': '#D9A24A', 'جملي': '#E06A1F', 'بني': '#B5622A', 'برتقالي': '#E06A1F', 'دهبي': '#8E62A8', 'فضي': '#8C93AE', 'تركواز': '#1C8E97', 'لبني': '#5E9CC4', 'أزرق': '#2B55A0', 'كحلي': '#25386E',
  'أخضر': '#3F8B5D', 'زيتي': '#7F8B3C', 'وردي': '#D9799A', 'بمبي': '#D9799A', 'روز': '#C9697F', 'موف': '#7E56A6', 'أبيض': '#C8B9A6', 'أوف وايت': '#C9B48E', 'أسود': '#5B1730', 'رمادي': '#7C7580', 'أصفر': '#D9A62B',
};
export const colorOf = (p: Product) => [...p.product_variants].sort((a, b) => a.sort - b.sort).find((v) => v.color)?.color ?? '';
export const silkOf = (p: Product) => SILK[colorOf(p)] ?? '#A5153F';

export const onSale = (p: Product) => p.product_variants.filter((v) => v.active && v.stock > 0).sort((a, b) => a.sort - b.sort);
export const sizesOf = (p: Product) => [...new Set(p.product_variants.filter((v) => v.active).sort((a, b) => a.sort - b.sort).map((v) => v.size).filter(Boolean))];

// ------------------------------------------------------------------ the customer's sizes
/** Dress, shoe, abaya and ring sizes are different scales, so each is remembered on its own. */
export const scaleOf = (p: Product) => { const s = sizesOf(p)[0]; const n = Number(s); return !s ? '' : !n ? 'letters' : n >= 48 ? 'abaya' : n >= 33 ? 'shoes' : 'ring'; };
export const useSizes = create<{ mine: Record<string, string>; keep: (p: Product, size: string) => void }>()(persist((set) => ({
  mine: {}, keep: (p, size) => { const k = scaleOf(p); if (k && size) set((s) => ({ mine: { ...s.mine, [k]: size } })); },
}), { name: 'remai-sizes', storage: createJSONStorage(() => AsyncStorage) }));
/** Her size in this piece, when it is in stock. */
export const mySize = (p: Product, mine: Record<string, string>) => { const s = mine[scaleOf(p)]; return s && onSale(p).some((v) => v.size === s) ? s : ''; };
export const variantFor = (p: Product, size: string): Variant | undefined => onSale(p).find((v) => v.size === size);

// ------------------------------------------------------------------ completing a look
const GOES: Record<string, string[]> = {
  'نبيتي': ['دهبي', 'بيج', 'جملي'], 'تركواز': ['جملي', 'دهبي', 'بيج'], 'بيج': ['جملي', 'دهبي', 'بيج', 'أسود'], 'أبيض': ['أزرق', 'جملي', 'دهبي', 'كحلي'], 'أوف وايت': ['جملي', 'دهبي', 'أزرق'], 'وردي': ['دهبي', 'بيج', 'نبيتي', 'روز'], 'أسود': ['دهبي', 'وردي', 'بيج', 'نبيتي'],
};
/** Picks pieces from the other departments that go with this one in colour and price, one kind each. */
export function completeLook(p: Product, all: Product[], shelves: Shelf[], n = 3, used: Set<string> = new Set()): Product[] {
  const dep = (x: Product) => shelves.find((s) => s.id === x.category_id)?.department;
  const mine = dep(p); const goes = GOES[colorOf(p)] ?? ['دهبي', 'جملي', 'بيج'];
  const score = (x: Product) => {
    const at = goes.indexOf(colorOf(x));
    return (at < 0 ? 0 : 4 - at) - Math.abs(Math.log(x.price / (p.price * 0.55))) - (used.has(x.id) ? 3 : 0) - (dep(x) === 'beauty' ? 1 : 0);
  };
  const pool = all.filter((x) => x.id !== p.id && dep(x) && dep(x) !== mine && onSale(x).length).sort((a, b) => score(b) - score(a));
  const out: Product[] = [];
  for (const x of pool) if (out.length < n && !out.some((o) => o.category_id === x.category_id)) out.push(x);
  out.forEach((x) => used.add(x.id));
  return out;
}
