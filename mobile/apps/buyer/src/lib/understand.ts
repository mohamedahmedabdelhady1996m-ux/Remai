import { arabicFor, money, normalizeAr, say, tr, type Department } from '@remai/core';

export type Asked = { words: string[][]; colors?: string[]; max?: number; min?: number; department?: Department; offers?: boolean; sort?: 'low' | 'high'; got: string[] };

// Each colour as customers say it, and the shades in the store that count as that colour.
const COLORS: [string, RegExp, string[]][] = [
  ['أسود', /^(ال)?(اسود|سودا|سوداء|سوده)$/, ['أسود']], ['أبيض', /^(ال)?(ابيض|بيضا|بيضاء|بيضه)$/, ['أبيض', 'أوف وايت']], ['بيج', /^(ال)?(بيج|كريمي|اوفوايت|سكري)$/, ['بيج', 'أوف وايت', 'جملي']],
  ['أحمر', /^(ال)?(احمر|حمرا|حمراء|نبيتي|نبيتى)$/, ['أحمر', 'نبيتي']], ['أزرق', /^(ال)?(ازرق|زرقا|زرقاء|كحلي|لبني)$/, ['أزرق', 'كحلي', 'لبني']], ['أخضر', /^(ال)?(اخضر|خضرا|خضراء|زيتي)$/, ['أخضر', 'زيتي']], ['تركواز', /^(ال)?(تركواز|تركوازي|فيروزي|بترولي)$/, ['تركواز']],
  ['وردي', /^(ال)?(وردي|بمبي|بينك|روز|زهري)$/, ['وردي', 'بمبي', 'روز']], ['بني', /^(ال)?(بني|جملي|هافان|كافيه)$/, ['بني', 'جملي']], ['موف', /^(ال)?(موف|بنفسجي|ليلا)$/, ['موف']], ['أصفر', /^(ال)?(اصفر|صفرا|مسطرده)$/, ['أصفر']], ['دهبي', /^(ال)?(دهبي|ذهبي|دهب|ذهب|جولد)$/, ['دهبي']], ['فضي', /^(ال)?(فضي|فضه|سيلفر)$/, ['فضي']],
];
const EN_COLORS: Record<string, string> = { black: 'أسود', white: 'أبيض', beige: 'بيج', cream: 'بيج', red: 'أحمر', burgundy: 'أحمر', maroon: 'أحمر', blue: 'أزرق', navy: 'أزرق', green: 'أخضر', olive: 'أخضر', turquoise: 'تركواز', teal: 'تركواز', pink: 'وردي', rose: 'وردي', brown: 'بني', tan: 'بني', purple: 'موف', mauve: 'موف', lilac: 'موف', yellow: 'أصفر', mustard: 'أصفر', gold: 'دهبي', golden: 'دهبي', silver: 'فضي' };
const DEPARTMENT: [RegExp, Department, string, string][] = [
  [/^(ال)?ملابس$|^clothes$|^clothing$/, 'clothing', 'ملابس', 'Clothing'], [/^(ال)?اكسسوارات$|^accessor(y|ies)$/, 'accessories', 'إكسسوارات', 'Accessories'], [/^beauty$/, 'beauty', 'جمال وعطور', 'Beauty'],
];
// Different words for the same thing, stems only, already in the search spelling.
const SAME = [['فستان', 'فساتين', 'دريس', 'سواريه'], ['شنط', 'حقيب', 'شنطه'], ['جزم', 'حذاء', 'كعب', 'شوز', 'صندل'], ['ايشارب', 'طرح', 'حجاب', 'سكارف'], ['نضار', 'نظار'], ['خاتم', 'خواتم', 'دبل'], ['حلق', 'حلقان'], ['سلسل', 'سلاسل', 'عقد', 'كوليه'], ['روج', 'ليبستيك', 'احمر شفا'], ['بلوز', 'قميص', 'شيميز', 'توب'], ['عباي', 'عبايه'], ['بنطلون', 'بناطيل', 'جينز']];
const SKIP = new Set('عايزه عايز عاوزه عاوز محتاجه ابغي حاجه حاجات في فى من ب بـ علي على لون لونها لونه و او يكون تكون جنيه جنيها ج ل سعر سعرها سعره بسعر حلو حلوه شيك i want need looking look for a an the in with of color colour colored coloured something some anything any piece please nice and or to egp le pound pounds'.split(' '));
const digits = (s: string) => s.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660)).replace(/(\d)[,،٬](?=\d{3})/g, '$1');

/** Reads "فستان أحمر تحت 1000" or "red dress under 1000" the way a shop assistant would: the piece, the colour, the budget. */
export function understand(text: string): Asked {
  const a: Asked = { words: [], got: [] };
  let t = ` ${normalizeAr(digits(text)).replace(/[%_\\()،,.؟?!"']/g, ' ')} `;
  t = t.replace(/ (?:من|بين|from|between) (\d+) (?:ل|لـ|الي|لحد|و|to|and) ?(\d+) /, (_m, x, y) => { a.min = Math.min(+x, +y); a.max = Math.max(+x, +y); a.got.push(tr(`من ${money(a.min)} لـ ${money(a.max)}`, `${money(a.min)} to ${money(a.max)}`)); return ' '; });
  t = t.replace(/ (?:تحت|اقل من|ارخص من|لحد|لغايه|حدود|في حدود|بحد اقصي|مايزيدش عن|ميزانيه|under|below|less than|up to|max|cheaper than) ?(?:ال)?(\d+) /, (_m, x) => { a.max = +x; a.got.push(tr(`لحد ${money(+x)}`, `up to ${money(+x)}`)); return ' '; });
  t = t.replace(/ (?:فوق|اكتر من|اغلي من|اعلي من|over|above|more than|from) ?(?:ال)?(\d+) /, (_m, x) => { a.min = +x; a.got.push(tr(`من ${money(+x)}`, `from ${money(+x)}`)); return ' '; });
  t = t.replace(/ (?:ارخص حاجه|الارخص|ارخص|رخيصه?|cheapest|cheap|lowest price) /, () => { a.sort = 'low'; a.got.push(tr('الأرخص أولاً', 'lowest price first')); return ' '; });
  t = t.replace(/ (?:عروض|العروض|عرض|خصم|خصومات|تخفيض|تخفيضات|اوفر|offers?|sale|discounts?|deals?) /, () => { a.offers = true; a.got.push(tr('عليها عرض', 'on offer')); return ' '; });
  t = t.replace(/ (?:اوف وايت|off white|off-white) /, ' اوفوايت ');
  for (const w of t.split(/\s+/).filter(Boolean)) {
    if (SKIP.has(w)) continue;
    const color = COLORS.find(([name, re]) => re.test(w) || EN_COLORS[w] === name);
    if (color && !a.colors) { a.colors = color[2]; a.got.push(say(color[0])); continue; }
    const d = DEPARTMENT.find(([re]) => re.test(w));
    if (d) { a.department = d[1]; a.got.push(tr(d[2], d[3])); continue; }
    const ar = /^[a-z]/.test(w) ? arabicFor(w) : []; // an English word: the Arabic ones the owners will have used
    if (ar.length) { a.words.push([...new Set([w, ...ar, ...SAME.filter((l) => l.some((x) => ar.some((y) => y.startsWith(x)))).flat()])]); continue; }
    const stem = w.length > 4 && w.startsWith('ال') ? w.slice(2) : w;
    const same = SAME.find((l) => l.some((x) => stem.startsWith(x) || (stem.length > 3 && x.startsWith(stem))));
    a.words.push(same ? [...new Set([stem, ...same])] : [stem]);
  }
  return a;
}
