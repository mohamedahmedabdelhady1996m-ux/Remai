/* The film player is in public/index.html, so that the entrance starts with the page instead of waiting for the app. */
type Player = {
  still: boolean; base: string; size: string; get: (src: string) => Promise<Blob>; entrance: { go: (a: { onOpen: () => void; onGone: () => void }) => void } | null;
  film: (box: HTMLElement, src: string, o: { from?: number; tick: (t: number, ended: boolean) => void; fail: () => void }) => () => void;
};
export const player = (window as unknown as { remai: Player }).remai;
