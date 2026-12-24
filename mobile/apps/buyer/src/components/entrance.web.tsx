import { useEffect } from 'react';
import { useCurtain } from '../lib/curtain';
import { player } from './film';

/** The entrance itself plays from public/index.html. It waits under the silk until the first look is ready, then opens. */
export function Entrance({ onOpen, onGone }: { onOpen: () => void; onGone: () => void }) {
  const ready = useCurtain((s) => s.ready);
  useEffect(() => {
    const go = () => { if (player.entrance) player.entrance.go({ onOpen, onGone }); else { onOpen(); onGone(); } };
    if (ready) { go(); return; }
    const late = setTimeout(go, 7000); // whatever is keeping it, she can use the store by now
    return () => clearTimeout(late);
  }, [ready]);
  return null;
}
