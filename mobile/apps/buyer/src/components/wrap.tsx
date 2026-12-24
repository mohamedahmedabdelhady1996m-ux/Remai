import type { ReactNode } from 'react';
import { GiftBox } from '@remai/core';

export function Wrap({ children, leaving, onGone }: { children: ReactNode; leaving: boolean; onGone: () => void }) {
  return <GiftBox mode="wrap" logo={require('../../assets/mark.webp')} leaving={leaving} onGone={onGone}>{children}</GiftBox>;
}
