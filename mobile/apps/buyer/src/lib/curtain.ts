import { create } from 'zustand';
/** True from the moment the entrance curtain starts to open. */
export const useCurtain = create<{ open: boolean }>(() => ({ open: false }));
