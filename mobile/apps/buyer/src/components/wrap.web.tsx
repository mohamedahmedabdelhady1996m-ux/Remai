import { useEffect, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { c } from '@remai/core';
import { useCurtain } from '../lib/curtain';
import { player } from './film';

/** The order is placed: satin comes down over the store and a bow is tied on it. `leaving` sweeps it up again. */
export function Wrap({ children, leaving, onGone }: { children: ReactNode; leaving: boolean; onGone: () => void }) {
  const holder = useRef<HTMLDivElement>(null), [said, say] = useState(false), scene = useRef<ReturnType<typeof player.scene> | null>(null), gone = useRef(onGone); gone.current = onGone;
  useEffect(() => { useCurtain.setState({ veil: true }); return () => useCurtain.setState({ veil: false }); }, []);
  useEffect(() => {
    const box = holder.current!, plain = () => { scene.current = null; box.style.background = c.tissue; say(true); };
    if (player.still) { plain(); return; }
    const it = scene.current = player.scene(box, {
      mode: 'wrap', fail: plain, ready: () => { it.go(); setTimeout(() => say(true), 1500); }, open: () => {}, end: () => gone.current(),
    });
    return () => it.stop();
  }, []);
  useEffect(() => {
    if (!leaving) return;
    if (scene.current) { scene.current.leave(); return; }
    const box = holder.current!; box.style.transition = 'opacity .3s'; box.style.opacity = '0'; const t = setTimeout(() => gone.current(), 300); return () => clearTimeout(t);
  }, [leaving]);
  const on = said && !leaving;
  return (
    <View style={[StyleSheet.absoluteFill, { zIndex: 40 }]}>
      <div ref={holder} style={{ position: 'absolute', inset: 0, overflow: 'hidden' }} />
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', opacity: on ? 1 : 0, transform: on ? 'none' : 'translateY(24px)', transition: 'opacity .7s, transform .9s cubic-bezier(.16,1,.3,1)', background: 'linear-gradient(rgba(255,246,244,0) 46%, rgba(255,246,244,.72))' }}>{children}</div>
    </View>
  );
}
