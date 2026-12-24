import { router } from 'expo-router';
import { Bar, Empty, Page } from '@remai/core';
import { Room } from '../components/room';

/** An old or mistyped link: say so in her language, with the way back to the store. */
export default function NotFound() {
  return (
    <Room>
      <Bar back title="ريماي" />
      <Page><Empty title="الصفحة دي مش موجودة" text="ممكن اللينك يكون قديم أو ناقص." action="اتفرجي على المتجر" onAction={() => router.replace('/shop')} /></Page>
    </Room>
  );
}
