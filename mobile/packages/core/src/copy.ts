/** Puts text on the clipboard. False when the browser would not allow it. */
export async function copyText(text: string): Promise<boolean> {
  if (typeof document === 'undefined') return false;
  try { await navigator.clipboard.writeText(text); return true; } catch { /* the older way below */ }
  const t = document.createElement('textarea');
  t.value = text; t.readOnly = true; t.style.cssText = 'position:fixed;opacity:0';
  document.body.appendChild(t); t.select();
  try { return document.execCommand('copy'); } catch { return false; } finally { t.remove(); }
}
