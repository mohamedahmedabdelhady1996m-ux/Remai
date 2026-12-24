import { Platform, useWindowDimensions } from 'react-native';

/** On a computer the store takes the whole window. Phones and narrow windows keep one column. */
export const WIDE = 900, BAR = 76;
export function useWide() {
  const { width: W, height: H } = useWindowDimensions(), wide = Platform.OS === 'web' && W >= WIDE;
  // The photograph hangs from top to bottom on the left; the words have the rest. `left` and `w` say where it hangs.
  return { wide, W, H, left: Math.round(W * 0.06), w: Math.round(Math.min(H * 0.8, W * 0.47)), pad: wide ? Math.round(W * 0.04) : 16, gap: wide ? 22 : 12 };
}
