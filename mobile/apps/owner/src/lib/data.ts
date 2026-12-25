import { useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ORDER_FIELDS, PRODUCT_FIELDS, ask, call, latinDigits, normalizeAr, notify, notifyError, supabase, useSession,
  type Category, type Order, type OrderStatus, type Product, type ReturnRow, type Settings, type Zone, arabicFor, localize } from '@remai/core';

export type Role = 'owner' | 'staff';
/** undefined while checking, null when this account has no access. */
export function useRole() {
  const session = useSession();
  const uid = session?.user.id;
  const q = useQuery({ queryKey: ['role', uid], enabled: !!uid, staleTime: 5 * 60_000,
    queryFn: async () => { const r = await supabase.from('staff').select('role').eq('user_id', uid!).maybeSingle(); if (r.error) throw r.error; return (r.data?.role as Role) ?? null; } });
  return { session, role: q.data, error: q.error, retry: q.refetch };
}
export const useIsOwner = () => useRole().role === 'owner';

export type Books = {
  orders: number; pieces: number; uncosted_pieces: number; sales: number; discounts: number; shipping: number; refunds: number;
  cost: number; expenses: number; profit: number; cash_sales: number; withdrawals: number; deposits: number; cash_change: number;
};
export type OpenPeriod = Books & { since: string | null; opening_cash: number; expected_cash: number; with_courier: number };
export type Closing = { id: number; period_start: string; period_end: string; report: Books; opening_cash: number; expected_cash: number; counted_cash: number; difference: number; note: string };
export type CashEntry = { id: number; kind: 'expense' | 'withdrawal' | 'deposit'; category: string; amount: number; note: string; at: string };
export type Dashboard = {
  by_status: Partial<Record<OrderStatus, number>>; pending_returns: number;
  low_stock: { id: string; name: string; size: string; color: string; stock: number }[];
  week: { day: string; total: number; orders: number }[] | null; top: { name: string; qty: number }[];
};
export type Coupon = { code: string; kind: 'percent' | 'fixed'; value: number; min_subtotal: number; ends_at: string | null; max_uses: number | null; used: number; active: boolean };
export type ReturnFull = ReturnRow & { shop_order_items: { name: string; size: string; color: string; image: string }; shop_orders: { customer_name: string; phone: string } };

export const useDashboard = () => useQuery({ queryKey: ['dashboard'], queryFn: () => call<Dashboard>('dashboard'), refetchInterval: 120_000 });
export const useSettings = () => useQuery({ queryKey: ['settings'], queryFn: () => ask<Settings>(supabase.from('store_settings').select('*').single()) });
export const useZones = () => useQuery({ queryKey: ['zones'], queryFn: () => ask<Zone[]>(supabase.from('shipping_zones').select('*').order('id')) });
export const useCategories = () => useQuery({ queryKey: ['categories'], queryFn: () => ask<Category[]>(supabase.from('product_categories').select('*').order('sort')) });
/** Ids of the categories customers can see now: switched on, with a product on sale. */
export const useShownCategories = () => useQuery({ queryKey: ['categories', 'shown'], queryFn: async () => (await ask<{ id: number }[]>(
  supabase.from('product_categories').select('id,store_products!inner(id)').eq('active', true).eq('store_products.active', true).limit(1, { referencedTable: 'store_products' }))).map((x) => x.id) });
/** Ids of the products put in to show the store at work. */
export const useSamples = () => useQuery({ queryKey: ['products', 'samples'], queryFn: async () => (await ask<{ id: string }[]>(supabase.from('store_products').select('id').eq('sample', true))).map((x) => x.id) });
export const useCoupons = () => useQuery({ queryKey: ['coupons'], queryFn: () => ask<Coupon[]>(supabase.from('coupons').select('*').order('created_at', { ascending: false })) });

const PAGE = 25;
export function useOrders(status: OrderStatus | 'all', search: string) {
  return useInfiniteQuery({
    queryKey: ['orders', status, search], initialPageParam: 0,
    queryFn: ({ pageParam }) => {
      let q = supabase.from('shop_orders').select(ORDER_FIELDS);
      const t = latinDigits(search).trim().replace(/[%_\\,()"]/g, '');
      if (t) q = /^\d{1,7}$/.test(t) ? q.eq('id', Number(t)) : /^\d+$/.test(t) ? q.like('phone', `%${t}%`) : q.ilike('customer_name', `%${t}%`);
      else if (status !== 'all') q = q.eq('status', status);
      // Work still to do: oldest first. Finished: newest first.
      return ask<Order[]>(q.order('id', { ascending: !t && (status === 'new' || status === 'confirmed') }).range(pageParam, pageParam + PAGE - 1));
    },
    getNextPageParam: (last, all) => (last.length === PAGE ? all.length * PAGE : undefined),
  });
}
export const useOrder = (id: number) => useQuery({ queryKey: ['order', id], queryFn: () => ask<Order>(supabase.from('shop_orders').select(ORDER_FIELDS).eq('id', id).single()) });
export const useUnpaid = () => useQuery({ queryKey: ['orders', 'unpaid'], queryFn: () => ask<Order[]>(supabase.from('shop_orders').select(ORDER_FIELDS).eq('status', 'delivered').is('cash_received_at', null).order('delivered_at').limit(500)) });

export function useProducts(search: string, show: 'all' | 'hidden') {
  return useInfiniteQuery({
    queryKey: ['products', search, show], initialPageParam: 0,
    queryFn: ({ pageParam }) => {
      let q = supabase.from('store_products').select(PRODUCT_FIELDS);
      if (show === 'hidden') q = q.eq('active', false);
      for (const w of normalizeAr(search).replace(/[%_\\,()]/g, ' ').split(/\s+/).filter(Boolean)) q = /^[a-z]/.test(w) ? q.or([w, ...arabicFor(w)].map((x) => `search.like.%${x}%`).join(',')) : q.like('search', `%${w}%`);
      return ask<Product[]>(q.order('created_at', { ascending: false }).order('id').range(pageParam, pageParam + PAGE - 1)).then((l) => l.map(localize));
    },
    getNextPageParam: (last, all) => (last.length === PAGE ? all.length * PAGE : undefined),
  });
}
export const useReturns = () => useQuery({ queryKey: ['returns'], queryFn: () => ask<ReturnFull[]>(supabase.from('shop_returns').select('*,shop_order_items(name,size,color,image),shop_orders(customer_name,phone)').order('id', { ascending: false }).limit(100)) });

export const useOpenPeriod = () => useQuery({ queryKey: ['books', 'open'], queryFn: () => call<OpenPeriod>('open_period') });
export const useReport = (from: string, to: string, enabled: boolean) => useQuery({ queryKey: ['books', from, to], enabled, queryFn: () => call<Books>('finance_report', { p_from: from, p_to: to }) });
export const useClosings = () => useQuery({ queryKey: ['books', 'closings'], queryFn: () => ask<Closing[]>(supabase.from('account_closings').select('*').order('period_end', { ascending: false }).limit(60)) });
export const useCashEntries = (since: string | null | undefined) => useQuery({ queryKey: ['books', 'entries', since], enabled: since !== undefined,
  queryFn: () => { let q = supabase.from('cash_entries').select('*').order('at', { ascending: false }).limit(200); if (since) q = q.gt('at', since); return ask<CashEntry[]>(q); } });

/** Runs a change, says how it went, and refreshes everything on screen. */
export function useAction() {
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const run = async (f: () => Promise<unknown>, done: string) => {
    if (busy) return false;
    setBusy(true);
    try { await f(); notify(done); return true; } catch (e) { notifyError(e); return false; } finally { setBusy(false); qc.invalidateQueries({ predicate: (q) => q.queryKey[0] !== 'role' }); }
  };
  return { busy, run };
}
