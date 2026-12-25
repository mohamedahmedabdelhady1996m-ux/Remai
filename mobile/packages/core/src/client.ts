import 'react-native-url-polyfill/auto';
import { AppState, Platform } from 'react-native';
import { createClient, type Session } from '@supabase/supabase-js';
import { QueryClient, focusManager } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { DEMO, SUPABASE_KEY, SUPABASE_URL } from './config';
import { sessionStorage } from './storage';

// Spelled out in full so that real builds drop the preview store entirely.
const preview = process.env.EXPO_PUBLIC_DEMO === '1' ? (require('./demo') as typeof import('./demo')) : null;

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: {
    storage: sessionStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false,
    ...(DEMO && typeof location !== 'undefined' ? { storageKey: `demo-${location.pathname.split('/')[1]}` } : null),
  },
  ...(preview ? { global: { fetch: preview.demoFetch } } : null),
});

let guest: typeof supabase | null = null;
/** Calls a database function as a passing guest, without signing this app in or out. */
export async function callAsGuest<T = void>(fn: string, args: Record<string, unknown>): Promise<T> {
  if (!guest) {
    const g = createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'passing-guest' },
      ...(preview ? { global: { fetch: preview.demoFetch } } : null),
    });
    const { error } = await g.auth.signInAnonymously();
    if (error) throw error;
    guest = g;
  }
  const { data, error } = await guest.rpc(fn, args);
  if (error) throw error;
  guest = null;
  return data as T;
}

export const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
});

// The other preview app changed the shared store.
if (DEMO && typeof window !== 'undefined') window.addEventListener('storage', () => queryClient.invalidateQueries());

if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (s) => {
    focusManager.setFocused(s === 'active');
    if (s === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}

/** Unwraps a Supabase answer: gives the data or throws the error. */
export async function ask<T>(q: PromiseLike<{ data: unknown; error: unknown }>): Promise<T> {
  const { data, error } = await q;
  if (error) throw error;
  return data as T;
}

/** Calls a database function that returns nothing or a single value. */
export async function call<T = void>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await supabase.rpc(fn, args);
  if (error) throw error;
  return data as T;
}

/** undefined while loading, null when signed out. */
export function useSession() {
  const [session, set] = useState<Session | null | undefined>(undefined);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => set(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => set(s));
    return () => data.subscription.unsubscribe();
  }, []);
  return session;
}
