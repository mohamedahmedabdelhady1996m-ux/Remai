import { create } from 'zustand';
/** `open` once the entrance hands over to the store. `photo` while a full-screen look is behind the tab bar. */
export const useCurtain = create<{ open: boolean; photo: boolean }>(() => ({ open: false, photo: true }));
