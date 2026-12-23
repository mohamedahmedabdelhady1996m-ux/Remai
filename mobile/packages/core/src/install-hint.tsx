import { useState } from 'react';
import { Platform, View } from 'react-native';
import { Share, X } from './icons';
import { c } from './theme';
import { IconButton, Txt } from './ui';

const KEY = 'remai-install-hint';
/** On an iPhone browser: how to put the app on the home screen, which costs nothing and needs no App Store. */
export function InstallHint() {
  const [show, setShow] = useState(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return false;
    const installed = window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone;
    return /iPhone|iPad/.test(navigator.userAgent) && !installed && !localStorage.getItem(KEY);
  });
  if (!show) return null;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: c.paper, borderRadius: 16, padding: 14 }}>
      <Share size={22} color={c.goldInk} />
      <View style={{ flex: 1 }}><Txt v="strong">ثبّت ريماي على الآيفون</Txt><Txt v="small">من زر المشاركة في Safari اختار "إضافة إلى الشاشة الرئيسية".</Txt></View>
      <IconButton icon={X} label="اخفي" size={18} color={c.muted} onPress={() => { localStorage.setItem(KEY, '1'); setShow(false); }} />
    </View>
  );
}
