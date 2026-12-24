import type { ReactNode } from 'react';
/** Only the Android app has a shell around the page (shell.web.tsx). */
export function ShellInsets({ children }: { children: ReactNode }) { return <>{children}</>; }
export const shellReady = () => {};
