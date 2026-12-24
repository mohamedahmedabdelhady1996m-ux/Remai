import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { Asset } from 'expo-asset';
import { film, stillness } from './film';

/*
 * The entrance: the MR monogram rises under raspberry silk, the silk is snatched away and leaves it standing in gold over
 * the first look, and the camera goes through it into the store. A path-traced film with transparency (assets/film.mp4).
 */
const OPEN = 2.75; // seconds: the camera starts through the gold
const SHORT = 1.2; // where it starts for someone who has seen it before

export function Entrance({ onOpen, onGone }: { onOpen: () => void; onGone: () => void }) {
  const holder = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = holder.current!; let here = true, opened = false, stop = () => {};
    const open = () => { if (!opened) { opened = true; onOpen(); } };
    const leave = (fade = true) => {
      if (!here) return; here = false; open();
      try { localStorage.setItem('remai-seen', '1'); } catch { /* private browsing */ }
      if (!fade) return onGone();
      box.style.transition = 'opacity .5s'; box.style.opacity = '0'; setTimeout(onGone, 480);
    };
    const skip = () => leave(); box.addEventListener('click', skip);
    if (stillness()) { leave(); return; }
    let seen = false; try { seen = !!localStorage.getItem('remai-seen'); } catch { /* private browsing */ }
    stop = film(box, Asset.fromModule(require('../../assets/film.mp4')).uri, { from: seen ? SHORT : 0, fail: skip, tick: (t, ended) => { box.style.background = 'none'; if (t >= OPEN) open(); if (ended) leave(false); } });
    return () => stop();
  }, []);
  // Until the first frame is ready it shows the same still of silk the page itself opened with (public/index.html).
  return (
    <View style={[StyleSheet.absoluteFill, { zIndex: 50 }]} accessibilityLabel="ريماي">
      <div ref={holder} style={{ position: 'absolute', inset: 0, background: 'var(--silk) center / cover' }} />
    </View>
  );
}
