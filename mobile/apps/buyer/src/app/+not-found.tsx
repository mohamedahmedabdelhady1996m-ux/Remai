import { router } from 'expo-router';
import { Bar, Empty, Page, tr } from '@remai/core';
import { Room } from '../components/room';

/** An old or mistyped link: say so in her language, with the way back to the store. */
export default function NotFound() {
  return (
    <Room>
      <Bar back title={tr('ريماي', 'Remai')} />
      <Page><Empty title={tr('الصفحة دي مش موجودة', 'This page doesn’t exist')} text={tr('ممكن اللينك يكون قديم أو ناقص.', 'The link may be old or incomplete.')} action={tr('اتفرجي على المتجر', 'Browse the shop')} onAction={() => router.replace('/shop')} /></Page>
    </Room>
  );
}
