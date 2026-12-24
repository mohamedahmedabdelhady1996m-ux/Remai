import { c } from '@remai/core';

export type Tone = { deep: string; clear: string };
/** On the web a page takes its colour from the photograph (tone.web.ts). In the installed app it keeps the store's own. */
export const useTone = (_uri?: string): Tone => ({ deep: c.paper, clear: `${c.paper}00` });
