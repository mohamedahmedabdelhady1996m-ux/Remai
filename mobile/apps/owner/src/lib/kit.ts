/* The finder (see kit.web.ts) belongs to the studio, which needs a browser. */
export const useKit = (): { on: 'idle' | 'loading' | 'ready' | 'failed'; part: number } => ({ on: 'idle', part: 0 });
export const kit = async (): Promise<unknown> => { throw new Error('NO_STUDIO'); };
export const kitAhead = () => {};
