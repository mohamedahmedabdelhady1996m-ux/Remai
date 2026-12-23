import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

/** What the bag remembers. Prices shown at checkout are read again from the store. */
export type BagLine = { variantId: string; productId: string; qty: number };
type Bag = {
  lines: BagLine[]; coupon: string; liked: string[];
  add: (l: BagLine, max: number) => void; setQty: (variantId: string, qty: number) => void; remove: (variantId: string) => void;
  setCoupon: (code: string) => void; clear: () => void; like: (productId: string) => void;
};
export const useBag = create<Bag>()(persist((set) => ({
  lines: [], coupon: '', liked: [],
  add: (l, max) => set((s) => {
    const at = s.lines.find((x) => x.variantId === l.variantId);
    if (!at) return { lines: [...s.lines, l] };
    return { lines: s.lines.map((x) => (x === at ? { ...x, qty: Math.min(x.qty + l.qty, max, 20) } : x)) };
  }),
  setQty: (id, qty) => set((s) => ({ lines: s.lines.map((x) => (x.variantId === id ? { ...x, qty } : x)) })),
  remove: (id) => set((s) => ({ lines: s.lines.filter((x) => x.variantId !== id) })),
  setCoupon: (coupon) => set({ coupon }),
  clear: () => set({ lines: [], coupon: '' }),
  like: (id) => set((s) => ({ liked: s.liked.includes(id) ? s.liked.filter((x) => x !== id) : [id, ...s.liked].slice(0, 200) })),
}), { name: 'remai-bag', storage: createJSONStorage(() => AsyncStorage) }));

export const useBagCount = () => useBag((s) => s.lines.reduce((n, l) => n + l.qty, 0));
