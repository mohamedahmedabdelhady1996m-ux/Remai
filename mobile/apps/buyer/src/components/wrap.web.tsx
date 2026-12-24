import { useEffect, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Asset } from 'expo-asset';
import { c } from '@remai/core';
import { film, stillness } from './film';

/** The order is placed: the silk from the entrance comes back and covers it. `leaving` snatches it away again. */
export function Wrap({ children, leaving, onGone }: { children: ReactNode; leaving: boolean; onGone: () => void }) {
  const holder = useRef<HTMLDivElement>(null), [said, say] = useState(false);
  useEffect(() => {
    const box = holder.current!, plain = () => { box.style.background = c.velvet; say(true); };
    if (stillness()) { plain(); return; }
    return film(box, Asset.fromModule(require('../../assets/wrap.mp4')).uri, { fail: plain, tick: (_, ended) => { if (ended) say(true); } });
  }, []);
  useEffect(() => {
    if (!leaving) return;
    const box = holder.current!; let done = false;
    const end = (ms: number) => { if (done) return; done = true; box.style.transition = `opacity ${ms}ms`; box.style.opacity = '0'; setTimeout(onGone, ms); };
    if (stillness() || box.style.background) { end(300); return; }
    const old = box.firstElementChild;
    return film(box, Asset.fromModule(require('../../assets/film.mp4')).uri, { from: 1.2, fail: () => end(300), tick: (t) => { old?.remove(); if (t > 1.95) end(380); } });
  }, [leaving]);
  const on = said && !leaving;
  return (
    <View style={[StyleSheet.absoluteFill, { zIndex: 40 }]}>
      <div ref={holder} style={{ position: 'absolute', inset: 0 }} />
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', opacity: on ? 1 : 0, transform: on ? 'none' : 'translateY(24px)', transition: 'opacity .7s, transform .9s cubic-bezier(.16,1,.3,1)', background: 'linear-gradient(rgba(60,4,26,0) 52%, rgba(60,4,26,.6))' }}>{children}</div>
    </View>
  );
}
