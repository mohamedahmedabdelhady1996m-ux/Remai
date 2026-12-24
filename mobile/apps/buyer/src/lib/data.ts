import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { DEPARTMENTS, ORDER_FIELDS, PRODUCT_FIELDS, ask, normalizeAr, supabase, useSession,
  type Category, type Department, type Order, type Product, type Settings, type Zone } from '@remai/core';

const SLOW = 10 * 60_000; // setup data that rarely changes
const PAGE = 20;

export const useSettings = () => useQuery({ queryKey: ['settings'], staleTime: 60_000, queryFn: () => ask<Settings>(supabase.from('store_settings').select('*').single()) });
export const useZones = () => useQuery({ queryKey: ['zones'], staleTime: SLOW, queryFn: () => ask<Zone[]>(supabase.from('shipping_zones').select('*').eq('active', true).order('id')) });
/** Only the categories with something on sale, each with its newest product. An empty one is never shown to a customer. */
export type Shelf = Category & { store_products: Pick<Product, 'images' | 'created_at'>[] };
export const useCategories = () => useQuery({ queryKey: ['categories'], staleTime: 60_000, queryFn: () => ask<Shelf[]>(
  supabase.from('product_categories').select('*,store_products!inner(images,created_at)').eq('active', true).eq('store_products.active', true).order('sort')
    .order('created_at', { referencedTable: 'store_products', ascending: false }).limit(1, { referencedTable: 'store_products' })) });
/** The departments to show, each with the photo of its newest product. */
export function useDepartments() {
  const cats = useCategories().data ?? [];
  return DEPARTMENTS.flatMap((d) => {
    const newest = cats.filter((x) => x.department === d.key).flatMap((x) => x.store_products).sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
    return newest.length ? [{ ...d, face: newest.find((p) => p.images.length)?.images[0] }] : [];
  });
}

export type Filter = { department?: Department; category?: number; q?: string; offers?: boolean; sort?: 'new' | 'low' | 'high' };
export function useProducts(f: Filter, enabled = true) {
  const cats = useCategories();
  const ids = f.category ? [f.category] : f.department ? cats.data?.filter((x) => x.department === f.department).map((x) => x.id) : undefined;
  return useInfiniteQuery({
    queryKey: ['products', f, ids],
    enabled: enabled && (!f.department || !!cats.data),
    placeholderData: keepPreviousData,
    initialPageParam: 0,
    queryFn: ({ pageParam }) => {
      let q = supabase.from('store_products').select(PRODUCT_FIELDS).eq('active', true);
      if (ids) q = q.in('category_id', ids);
      if (f.offers) q = q.not('compare_at_price', 'is', null);
      for (const w of normalizeAr(f.q ?? '').replace(/[%_\\,()]/g, ' ').split(/\s+/).filter(Boolean)) q = q.like('search', `%${w}%`);
      q = f.sort === 'low' || f.sort === 'high' ? q.order('price', { ascending: f.sort === 'low' }) : q.order('created_at', { ascending: false });
      return ask<Product[]>(q.order('id').range(pageParam, pageParam + PAGE - 1));
    },
    getNextPageParam: (last, all) => (last.length === PAGE ? all.length * PAGE : undefined),
  });
}
export const useFeatured = () => useQuery({ queryKey: ['featured'], queryFn: () => ask<Product[]>(supabase.from('store_products').select(PRODUCT_FIELDS).eq('active', true).eq('featured', true).order('created_at', { ascending: false }).limit(8)) });
export const useProduct = (id: string) => useQuery({ queryKey: ['product', id], queryFn: () => ask<Product>(supabase.from('store_products').select(PRODUCT_FIELDS).eq('id', id).single()) });
/** Live price and stock for a list of products (the bag, favourites). */
export function useProductsById(ids: string[], key: string) {
  const list = [...new Set(ids)].sort();
  return useQuery({ queryKey: [key, list], enabled: list.length > 0, staleTime: 0, placeholderData: keepPreviousData,
    queryFn: () => ask<Product[]>(supabase.from('store_products').select(PRODUCT_FIELDS).eq('active', true).in('id', list)) });
}

export function useOrders() {
  const uid = useSession()?.user.id;
  return useQuery({ queryKey: ['orders', uid], enabled: !!uid, staleTime: 5_000,
    queryFn: () => ask<Order[]>(supabase.from('shop_orders').select(ORDER_FIELDS).eq('user_id', uid!).order('id', { ascending: false }).limit(50)) });
}
export const orderQuery = (id: number, uid?: string) => ({ queryKey: ['order', id, uid], staleTime: 5_000,
  queryFn: () => ask<Order>(supabase.from('shop_orders').select(ORDER_FIELDS).eq('id', id).single()) });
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
