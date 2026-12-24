import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Department, Product, Variant } from '@remai/core';
import type { Shelf } from './data';

export const SWATCH: Record<string, string> = {
  'أسود': '#17110F', 'أبيض': '#FFFFFF', 'أوف وايت': '#F4EDE0', 'بيج': '#D9C3A0', 'كحلي': '#1F2A4A', 'أزرق': '#2F5FA8', 'لبني': '#A9CDE8', 'أحمر': '#B3202A', 'نبيتي': '#6B1730',
  'بمبي': '#EDB1BC', 'وردي': '#EDB1BC', 'روز': '#D98C96', 'أخضر': '#2F6B4A', 'زيتي': '#5F6334', 'تركواز': '#2B7F80', 'بني': '#6B432A', 'جملي': '#B98149', 'رمادي': '#8C8A8C', 'موف': '#8D6AA6', 'أصفر': '#E3B93C', 'برتقالي': '#DD7A35', 'دهبي': '#D3A24C', 'فضي': '#C3C6CB',
};

/** A piece stands in a world that makes its own colour sing: burgundy in candy pink, turquoise in mango. */
export type World = { bg: string; glow: string; deep: string; pop: string };
const pink: World = { bg: '#FF8FA8', glow: '#FFC6D2', deep: '#5C0A2A', pop: '#FFD84D' };
const mango: World = { bg: '#FFB31F', glow: '#FFDA80', deep: '#07484B', pop: '#FF8FA0' };
const lagoon: World = { bg: '#35BCC6', glow: '#9BE7E6', deep: '#063B45', pop: '#FFE08A' };
const lilac: World = { bg: '#AE92FF', glow: '#D8CBFF', deep: '#2A1259', pop: '#FFD84D' };
const pistachio: World = { bg: '#B9E07C', glow: '#E0F5BB', deep: '#5A1240', pop: '#FFA3BF' };
const tangerine: World = { bg: '#FF8650', glow: '#FFC29F', deep: '#3D0B1E', pop: '#FFE3A1' };
const lemon: World = { bg: '#FFD53D', glow: '#FFEC9E', deep: '#16286B', pop: '#FF9DB4' };
const mint: World = { bg: '#66D3B2', glow: '#B9F0DE', deep: '#0B3D38', pop: '#FFD84D' };
export const WORLD: Record<string, World> = {
  'نبيتي': pink, 'أحمر': pink, 'تركواز': mango, 'لبني': mango, 'أخضر': mango, 'بيج': lagoon, 'جملي': lagoon, 'بني': lagoon, 'برتقالي': lagoon, 'أبيض': lilac, 'أوف وايت': tangerine, 'أصفر': lilac, 'وردي': pistachio, 'بمبي': pistachio, 'روز': pistachio,
  'أسود': tangerine, 'أزرق': lemon, 'كحلي': lemon, 'موف': lemon, 'دهبي': mint, 'فضي': pink, 'زيتي': tangerine, 'رمادي': pink,
};
export const DEPARTMENT_WORLD: Record<Department, World> = { clothing: pink, accessories: mint, shoes_bags: lilac, beauty: mango };
export const colorOf = (p: Product) => [...p.product_variants].sort((a, b) => a.sort - b.sort).find((v) => v.color)?.color ?? '';
export const worldOf = (p: Product) => WORLD[colorOf(p)] ?? [pink, mint, lilac, tangerine][p.name.length % 4];

/** A photo named "…-cut.webp" is the piece without its background. */
const CUT = /-cut\.\w+$/;
export const cutOf = (p: Product) => p.images.find((x) => CUT.test(x));
export const photosOf = (p: Product) => p.images.filter((x) => !CUT.test(x));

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
    return (at < 0 ? 0 : 4 - at) + (cutOf(x) ? 1.5 : 0) - Math.abs(Math.log(x.price / (p.price * 0.55))) - (used.has(x.id) ? 3 : 0) - (dep(x) === 'beauty' ? 1 : 0);
  };
  const pool = all.filter((x) => x.id !== p.id && dep(x) && dep(x) !== mine && onSale(x).length).sort((a, b) => score(b) - score(a));
  const out: Product[] = [];
  for (const x of pool) if (out.length < n && !out.some((o) => o.category_id === x.category_id)) out.push(x);
  out.forEach((x) => used.add(x.id));
  return out;
}
