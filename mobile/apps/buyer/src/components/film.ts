/* The entrance is in public/index.html, so that it starts with the page instead of waiting for the app. */
type Scene = { go: () => void; leave: () => void; stop: () => void };
type Player = {
  still: boolean; entrance: { go: (a: { onOpen: () => void; onGone: () => void }) => void } | null;
  /** Covers `box` with satin and ties the bow on it, until `leave` sweeps it up again. */
  scene: (box: HTMLElement, o: { mode: 'wrap'; ready: () => void; open: () => void; end: () => void; fail: () => void }) => Scene;
};
export const player = (window as unknown as { remai: Player }).remai;
