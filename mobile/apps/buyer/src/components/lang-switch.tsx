import { EN, Press, Txt, c, font, setLang, tr } from '@remai/core';

/** The other language, named in itself, one touch away. */
export function LangSwitch() {
  return (
    <Press accessibilityRole="button" accessibilityLabel={tr('Switch to English', 'التحويل للعربي')} hitSlop={4} onPress={() => setLang(EN ? 'ar' : 'en')} style={{ minWidth: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
      <Txt color={c.ink} style={{ fontFamily: font.medium, fontSize: EN ? 15 : 14, lineHeight: 24 }}>{EN ? 'عربي' : 'EN'}</Txt>
    </Press>
  );
}
