/** In a window between a phone and a computer the look she is on fills the whole room: its own light and colours, out of focus, behind the app. */
let box: HTMLElement | null = null, now = '';
const shade = document.createElement('div'); shade.style.cssText = 'position:absolute;inset:0;margin:0 auto;width:560px;box-shadow:0 0 90px 10px rgba(80,20,40,.18)';
export function ambient(uri?: string) {
  if (!uri || uri === now || innerWidth < 700 || innerWidth >= 900) return; now = uri;
  if (!box) { box = document.createElement('div'); box.style.cssText = 'position:fixed;inset:0;z-index:-1;overflow:hidden;pointer-events:none'; document.body.prepend(box); document.body.style.background = 'none'; }
  const im = new Image(); im.onload = () => {
    if (now !== uri || !box) return;
    const d = document.createElement('div'); d.style.cssText = `position:absolute;inset:-90px;background:url("${uri}") center 30%/cover;filter:blur(46px) saturate(1.15) brightness(1.04)`;
    box.append(d); shade.remove(); box.append(shade); d.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 900, easing: 'ease' }).onfinish = () => { while (box?.firstChild && box.firstChild !== d) box.firstChild.remove(); };
  }; im.src = uri;
}
