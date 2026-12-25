import { keepPreviousData, queryOptions, useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { DEPARTMENTS, ORDER_FIELDS, PRODUCT_FIELDS, SUPABASE_URL, DEMO, EN, ask, english, localize, localizeOrder, say, queryClient, supabase, useSession,
  type Category, type Department, type Order, type Product, type Settings, type Zone } from '@remai/core';

import { understand } from './understand';

const SLOW = 10 * 60_000; // setup data that rarely changes
const PAGE = 20;

/** Everything the owners typed is put in the customer's language as it arrives, so the pages only ever show it. */
const products = async (q: Parameters<typeof ask>[0]) => (await ask<Product[]>(q)).map(localize);
const named = async <T extends { name: string }>(q: Parameters<typeof ask>[0]) => (await ask<T[]>(q)).map((x) => ({ ...x, name: say(x.name) }));

const settingsQuery = queryOptions({ queryKey: ['settings'], staleTime: 60_000, queryFn: async () => { const s = await ask<Settings>(supabase.from('store_settings').select('*').single()), x = english(s.announcement); return { ...s, announcement: (EN && x.name) || x.ar }; } });
export const useSettings = () => useQuery(settingsQuery);
export const useZones = () => useQuery({ queryKey: ['zones'], staleTime: SLOW, queryFn: () => named<Zone>(supabase.from('shipping_zones').select('*').eq('active', true).order('id')) });
/** Only the categories with something on sale, each with its newest product. An empty one is never shown to a customer. */
export type Shelf = Category & { store_products: Pick<Product, 'images' | 'created_at'>[] };
const categoriesQuery = queryOptions({ queryKey: ['categories'], staleTime: 60_000, queryFn: () => named<Shelf>(
  supabase.from('product_categories').select('*,store_products!inner(images,created_at)').eq('active', true).eq('store_products.active', true).order('sort')
    .order('created_at', { referencedTable: 'store_products', ascending: false }).limit(1, { referencedTable: 'store_products' })) });
export const useCategories = () => useQuery(categoriesQuery);
/** The departments to show, each with the photo of its newest product. */
export function useDepartments() {
  const cats = useCategories().data ?? [];
  return DEPARTMENTS.flatMap((d) => {
    const newest = cats.filter((x) => x.department === d.key).flatMap((x) => x.store_products).sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
    return newest.length ? [{ ...d, face: newest.find((p) => p.images.length)?.images[0] }] : [];
  });
}

export type Filter = { department?: Department; category?: number; q?: string; offers?: boolean; sort?: 'new' | 'low' | 'high' };
export function useProducts(given: Filter, enabled = true) {
  const cats = useCategories();
  const a = understand(given.q ?? '');
  const f = { ...given, department: given.department ?? a.department, offers: given.offers || a.offers, sort: a.sort ?? given.sort };
  const ids = f.category ? [f.category] : f.department ? cats.data?.filter((x) => x.department === f.department).map((x) => x.id) : undefined;
  return useInfiniteQuery({
    queryKey: ['products', f, ids],
    enabled: enabled && (!f.department || !!cats.data),
    placeholderData: keepPreviousData,
    initialPageParam: 0,
    queryFn: ({ pageParam }) => {
      let q = supabase.from('store_products').select(a.colors ? `${PRODUCT_FIELDS},hue:product_variants!inner(color)` : PRODUCT_FIELDS).eq('active', true);
      if (a.colors) q = q.in('hue.color', a.colors).eq('hue.active', true);
      if (a.max) q = q.lte('price', a.max);
      if (a.min) q = q.gte('price', a.min);
      if (ids) q = q.in('category_id', ids);
      if (f.offers) q = q.not('compare_at_price', 'is', null);
      for (const w of a.words) q = w.length > 1 ? q.or(w.map((x) => `search.like.%${x}%`).join(',')) : q.like('search', `%${w[0]}%`);
      q = f.sort === 'low' || f.sort === 'high' ? q.order('price', { ascending: f.sort === 'low' }) : q.order('created_at', { ascending: false });
      return products(q.order('id').range(pageParam, pageParam + PAGE - 1));
    },
    getNextPageParam: (last, all) => (last.length === PAGE ? all.length * PAGE : undefined),
  });
}
const featuredQuery = queryOptions({ queryKey: ['featured'], queryFn: () => products(supabase.from('store_products').select(PRODUCT_FIELDS).eq('active', true).eq('featured', true).order('created_at', { ascending: false }).limit(8)) });
export const useFeatured = () => useQuery(featuredQuery);
/** The newest pieces, to complete looks from. */
const catalogQuery = queryOptions({ queryKey: ['catalog'], staleTime: 60_000, queryFn: () => products(supabase.from('store_products').select(PRODUCT_FIELDS).eq('active', true).order('created_at', { ascending: false }).limit(60)) });
export const useCatalog = () => useQuery(catalogQuery);
/** A product she has just seen in a list opens at once; its price and stock are checked again behind it. */
const seen = (id: string) => {
  for (const [, d] of queryClient.getQueriesData<Product[] | { pages: Product[][] }>({ predicate: (q) => ['catalog', 'featured', 'products', 'bag'].includes(q.queryKey[0] as string) })) {
    const p = (Array.isArray(d) ? d : d?.pages.flat())?.find((x) => x.id === id); if (p) return p;
  }
};
export const useProduct = (id: string) => useQuery({ queryKey: ['product', id], placeholderData: () => seen(id), queryFn: async () => localize(await ask<Product>(supabase.from('store_products').select(PRODUCT_FIELDS).eq('id', id).single())) });
/** Live price and stock for a list of products (the bag, favourites). */
export function useProductsById(ids: string[], key: string) {
  const list = [...new Set(ids)].sort();
  return useQuery({ queryKey: [key, list], enabled: list.length > 0, staleTime: 0, placeholderData: keepPreviousData,
    queryFn: () => products(supabase.from('store_products').select(PRODUCT_FIELDS).eq('active', true).in('id', list)) });
}

/** Orders keep Arabic names. For English they are read again from the products, where they are still on sale. */
async function orders(q: Parameters<typeof ask>[0]) {
  const got = await ask<Order[]>(q), ids = EN ? [...new Set(got.flatMap((o) => o.shop_order_items.flatMap((i) => (i.product_id ? [i.product_id] : []))))] : [];
  const now = ids.length ? await products(supabase.from('store_products').select('id,name,description').in('id', ids)).catch(() => []) : [];
  return got.map((o) => localizeOrder(o, now));
}
export function useOrders() {
  const uid = useSession()?.user.id;
  return useQuery({ queryKey: ['orders', uid], enabled: !!uid, staleTime: 5_000,
    queryFn: () => orders(supabase.from('shop_orders').select(ORDER_FIELDS).eq('user_id', uid!).order('id', { ascending: false }).limit(50)) });
}
export const orderQuery = (id: number, uid?: string) => ({ queryKey: ['order', id, uid], staleTime: 5_000,
  queryFn: async () => { const [o] = await orders(supabase.from('shop_orders').select(ORDER_FIELDS).eq('id', id)); if (!o) throw new Error('NOT_FOUND'); return o; } });
export function useOrder(id: number) {
  const uid = useSession()?.user.id;
  return useQuery({ ...orderQuery(id, uid), enabled: !!uid, refetchInterval: 60_000 });
}

/** Shopping needs no account: a guest identity is created the first time one is needed. */
export async function ensureUser() {
  const { data } = await supabase.auth.getSession();
  if (data.session) return data.session.user;
  const r = await supabase.auth.signInAnonymously();
  if (r.error) throw r.error;
  return r.data.user!;
}

/*
 * The front of the store is remembered on the device, so that coming back shows it at once; it is checked again in the background.
 * Only public things: products, categories and settings. Never orders or anything about her.
 */
const FRONT = [settingsQuery, categoriesQuery, featuredQuery, catalogQuery] as { queryKey: readonly unknown[] }[], KEEP = `remai-front-2${EN ? '-en' : ''}${DEMO ? '-demo' : ''}${SUPABASE_URL.slice(8, 14)}`, WEEK = 7 * 86_400_000;
export function openFront() {
  if (typeof localStorage !== 'undefined') try {
    for (const [i, { at, data }] of (JSON.parse(localStorage.getItem(KEEP) ?? '[]') as { at: number; data: unknown }[]).entries()) if (Date.now() - at < WEEK) queryClient.setQueryData(FRONT[i].queryKey, data, { updatedAt: at });
    let t: ReturnType<typeof setTimeout>;
    queryClient.getQueryCache().subscribe((e) => {
      if (e.type !== 'updated' || e.action.type !== 'success' || !FRONT.some((f) => f.queryKey[0] === e.query.queryKey[0])) return;
      clearTimeout(t); t = setTimeout(() => {
        const all = FRONT.map((f) => queryClient.getQueryState(f.queryKey)); if (all.some((q) => !q?.data)) return;
        try { localStorage.setItem(KEEP, JSON.stringify(all.map((q) => ({ at: q!.dataUpdatedAt, data: q!.data })))); } catch { /* full or private: it only opens slower */ }
      }, 1500);
    });
  } catch { /* unreadable: start fresh */ }
  // Asked for before anything is drawn, so the answers are on their way while the app is still getting up.
  queryClient.prefetchQuery(settingsQuery); queryClient.prefetchQuery(categoriesQuery); queryClient.prefetchQuery(featuredQuery); queryClient.prefetchQuery(catalogQuery);
}
