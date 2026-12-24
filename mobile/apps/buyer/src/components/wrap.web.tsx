import { useEffect, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { c } from '@remai/core';
import { player } from './film';

/** The order is placed: a sheet of silk comes and covers it, with the mark pressed into it. `leaving` snatches it away again. */
export function Wrap({ children, leaving, onGone }: { children: ReactNode; leaving: boolean; onGone: () => void }) {
  const holder = useRef<HTMLDivElement>(null), [said, say] = useState(false);
  useEffect(() => {
    const box = holder.current!, plain = () => { box.style.background = c.velvet; say(true); };
    if (player.still) { plain(); return; }
    return player.film(box, `${player.base}wrap${player.size}`, { fail: plain, tick: (_, ended) => { if (ended) say(true); } });
  }, []);
  useEffect(() => {
    if (!leaving) return;
    const box = holder.current!; let done = false;
    const end = (ms: number) => { if (done) return; done = true; box.style.transition = `opacity ${ms}ms`; box.style.opacity = '0'; setTimeout(onGone, ms); };
    if (player.still || box.style.background) { end(300); return; }
    const old = box.firstElementChild;
    return player.film(box, `${player.base}away${player.size}`, { from: 0.1, fail: () => end(300), tick: (t) => { old?.remove(); if (t > 0.85) end(380); } });
  }, [leaving]);
  const on = said && !leaving;
  return (
    <View style={[StyleSheet.absoluteFill, { zIndex: 40 }]}>
      <div ref={holder} style={{ position: 'absolute', inset: 0 }} />
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', opacity: on ? 1 : 0, transform: on ? 'none' : 'translateY(24px)', transition: 'opacity .7s, transform .9s cubic-bezier(.16,1,.3,1)', background: 'linear-gradient(rgba(60,4,26,0) 52%, rgba(60,4,26,.6))' }}>{children}</div>
    </View>
  );
}
