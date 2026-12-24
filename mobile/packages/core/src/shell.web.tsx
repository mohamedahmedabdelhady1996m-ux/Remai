import { useEffect, useState, type ReactNode } from 'react';
import { SafeAreaInsetsContext, type EdgeInsets } from 'react-native-safe-area-context';

/** The Android app is this same page inside a small shell (mobile/shell). It tells the page where the clock and the buttons are. */
type Shell = { insets(): string; ready(): void; share(text: string): void };
const shell = (window as { RemaiShell?: Shell }).RemaiShell;
if (shell) (navigator as { share?: (d: ShareData) => Promise<void> }).share = async (d) => shell.share([d.text ?? d.title, d.url].filter(Boolean).join('\n'));
const read = (): EdgeInsets => JSON.parse(shell!.insets());

export function ShellInsets({ children }: { children: ReactNode }) {
  return shell ? <Inside>{children}</Inside> : <>{children}</>;
}
function Inside({ children }: { children: ReactNode }) {
  const [at, setAt] = useState(read);
  useEffect(() => { const again = () => setAt(read()); again(); window.addEventListener('remai-insets', again); return () => window.removeEventListener('remai-insets', again); }, []);
  return <SafeAreaInsetsContext.Provider value={at}>{children}</SafeAreaInsetsContext.Provider>;
}
/** The first screen is up: the shell takes its opening picture away. */
export const shellReady = () => shell?.ready();
