import { router } from 'expo-router';

/*
 * The photograph she taps grows into the product page, and shrinks back to its place on the way out. The browser does the
 * moving itself (View Transitions), away from the code, so it stays smooth on a busy phone. Older browsers just change page.
 */
const NAME = 'piece';
let last: HTMLElement | null = null;
const can = () => 'startViewTransition' in document && !matchMedia('(prefers-reduced-motion: reduce)').matches;
const name = (el: HTMLElement | null | undefined, on: boolean) => { if (el) el.style.setProperty('view-transition-name', on ? NAME : 'none'); };
const shown = (el: Element | null | undefined): el is HTMLElement => !!el && el.isConnected && el.getBoundingClientRect().width > 0;
const page = () => [...document.querySelectorAll<HTMLElement>('[data-piece]')].find(shown);
const until = (ok: () => unknown) => new Promise<void>((done) => { const t0 = Date.now(), look = () => (ok() || Date.now() - t0 > 350 ? done() : setTimeout(look, 8)); look(); });

function run(change: () => Promise<void>, clear: () => void) {
  const t = document.startViewTransition(change), skip = () => t.skipTransition(); // a new touch is never kept waiting
  addEventListener('pointerdown', skip, { once: true });
  t.ready.catch(() => {}); t.finished.catch(() => {}).then(() => { removeEventListener('pointerdown', skip); clear(); });
}

/** `from` is the tapped element: the photograph itself, or something holding one marked data-photo. */
export function openProduct(id: string, from?: unknown) {
  const go = () => router.push(`/product/${id}`), el = from instanceof HTMLElement ? from.closest<HTMLElement>('[data-photo]') ?? from.querySelector<HTMLElement>('[data-photo]') ?? from : null;
  if (!can()) return go();
  const old = page(); name(old, false); name(el, true); last = el;
  run(async () => { go(); await until(() => page()?.dataset.piece === id); name(el, false); name(page(), true); }, () => name(page(), false));
}
export function goBack() {
  const go = () => (router.canGoBack() ? router.back() : router.replace('/')), el = page();
  if (!can() || !el) return go();
  name(el, true); const to = last; last = null;
  run(async () => { go(); await until(() => !shown(el)); name(el, false); if (shown(to)) name(to, true); }, () => name(to, false));
}
