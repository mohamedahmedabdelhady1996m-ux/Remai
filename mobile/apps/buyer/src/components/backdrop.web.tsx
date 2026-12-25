import { useEffect, useRef } from 'react';

/**
 * The room the photograph hangs in, lit by its own colours. It is painted at an eighth of its size and enlarged, so a whole
 * window of soft light costs next to nothing.
 */
export function Backdrop({ uri, frame }: { uri?: string; frame?: { left: number; w: number } }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!uri) return; let live = true; const im = new Image();
    im.onload = () => {
      const b = box.current; if (!live || !b) return;
      const d = document.createElement('div'), p = document.createElement('div'); d.style.cssText = 'position:absolute;inset:0;overflow:hidden'; d.append(p);
      p.style.cssText = `position:absolute;left:-2vw;top:-2vh;width:13vw;height:13vh;transform-origin:0 0;transform:scale(8);will-change:transform;background:url("${uri}") center 30%/cover;filter:blur(7px) saturate(1.25) brightness(1.12)`;
      b.append(d); d.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 900, easing: 'ease' }).onfinish = () => { while (b.firstChild && b.firstChild !== d) b.firstChild.remove(); };
    }; im.src = uri;
    return () => { live = false; };
  }, [uri]);
  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', background: '#FCF4F2' }}>
      <div ref={box} style={{ position: 'absolute', inset: 0 }} />
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(90deg,rgba(252,244,242,.35),rgba(252,244,242,.78) 75%)' }} />
      {frame ? <div style={{ position: 'absolute', top: -60, bottom: -60, left: frame.left, width: frame.w, boxShadow: '0 0 110px 10px rgba(80,20,40,.20)' }} /> : null}
    </div>
  );
}
