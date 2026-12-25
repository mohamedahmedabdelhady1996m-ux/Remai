/*
 * The store speaks Arabic and English. The page itself says which one (public/index.html sets <html lang> from what the
 * device remembers, before anything is drawn), so the language never changes while the app runs: switching loads the page
 * again. Each app remembers its own choice, and starts in Arabic.
 */
export const EN = typeof document !== 'undefined' && document.documentElement.lang === 'en';
/** Both languages side by side, where they are used. */
export const tr = <T,>(ar: T, en: T): T => (EN ? en : ar);
/** Between the parts of a list. */
export const SEP = EN ? ', ' : '، ';

export function setLang(to: 'ar' | 'en') {
  if (typeof document === 'undefined') return;
  const url = new URL(location.href);
  try { localStorage.setItem((window as { remaiLang?: string }).remaiLang ?? 'remai-lang', to); sessionStorage.setItem('remai-stay', '1'); } catch { url.searchParams.set('lang', to); } // nothing can be kept: the address says it
  const root = document.getElementById('root');
  if (root) { root.style.transition = 'opacity .16s'; root.style.opacity = '0'; }
  setTimeout(() => location.replace(url.href), 170);
}

/** Spelling that does not matter to a reader, taken away: the database searches the same way. */
export const normalizeAr = (s: string) =>
  s.toLowerCase().replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').trim();
