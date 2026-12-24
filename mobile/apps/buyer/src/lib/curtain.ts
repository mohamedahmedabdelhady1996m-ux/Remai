import { create } from 'zustand';
/** `ready` once the first screen is drawn. `open` once the entrance hands over to the store. `photo` while a full-screen look is behind the tab bar. */
export const useCurtain = create<{ open: boolean; photo: boolean; ready: boolean }>(() => ({ open: false, ready: false, photo: true }));
