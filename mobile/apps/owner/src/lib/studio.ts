/* The studio (see studio.web.ts) needs a browser's canvas. The owner's app is that page on every phone, so a purely native build only keeps the photo as it is. */
export type Stand = 'full' | 'bust' | 'obj';
export type Cut = { stand: Stand; tone: number; sure: boolean };
export const canStage: boolean = false;
export const TONES: readonly { name: string; dot: string }[] = [];
export async function hang(_uri: string, _tone?: number): Promise<HTMLCanvasElement> { throw new Error('CUT'); }
export const warmStudio = () => {};
export const cutOut = async (_uri: string, _clothes: boolean | null): Promise<Cut> => { throw new Error('NO_STUDIO'); };
export const stage = async (_cut: Cut, _tone?: number, _stand?: Stand): Promise<{ toDataURL(type: string, quality: number): string }> => { throw new Error('NO_STUDIO'); };
