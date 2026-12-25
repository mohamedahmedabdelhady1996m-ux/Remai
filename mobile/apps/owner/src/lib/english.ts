import { DEMO, supabase } from '@remai/core';

/** The English name and description of a product, written by the owners' site at /english. Undefined when it can't be had, as while that site has no translator: a product is never held up for it. */
export async function writeEnglish(name: string, text: string): Promise<{ name: string; text: string } | undefined> {
  if (DEMO) return;
  const stop = new AbortController(), late = setTimeout(() => stop.abort(), 9000);
  try {
    const { data } = await supabase.auth.getSession();
    const r = await fetch('https://remai-owner.pages.dev/english', { method: 'POST', signal: stop.signal, body: JSON.stringify({ name, text }), headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${data.session?.access_token}` } });
    if (r.ok) return await r.json();
  } catch { /* no connection */ } finally { clearTimeout(late); }
}
