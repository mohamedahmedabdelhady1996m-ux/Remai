/* The entrance is in public/index.html, so that it starts with the page instead of waiting for the app. */
type Scene = { go: () => void; leave: () => void; stop: () => void };
type Player = {
  still: boolean; entrance: { go: (a: { onOpen: () => void; onGone: () => void }) => void } | null;
  /** Plays the gold mark over silk from `from`, waits at `pause` until `leave`, with the mark `up` from the middle and `far` times as far. */
  scene: (box: HTMLElement, o: { from?: number; pause?: number; up?: number; far?: number; tick: (t: number, ended: boolean) => void; ready: () => void; fail: () => void }) => Scene;
};
export const player = (window as unknown as { remai: Player }).remai;
