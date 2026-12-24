import { DEPARTMENTS, money, normalizeAr, type Department } from '@remai/core';

export type Asked = { words: string[][]; colors?: string[]; max?: number; min?: number; department?: Department; offers?: boolean; sort?: 'low' | 'high'; got: string[] };

// Each colour as customers say it, and the shades in the store that count as that colour.
const COLORS: [string, RegExp, string[]][] = [
  ['أسود', /^(ال)?(اسود|سودا|سوداء|سوده)$/, ['أسود']], ['أبيض', /^(ال)?(ابيض|بيضا|بيضاء|بيضه)$/, ['أبيض', 'أوف وايت']], ['بيج', /^(ال)?(بيج|كريمي|اوفوايت|سكري)$/, ['بيج', 'أوف وايت', 'جملي']],
  ['أحمر', /^(ال)?(احمر|حمرا|حمراء|نبيتي|نبيتى)$/, ['أحمر', 'نبيتي']], ['أزرق', /^(ال)?(ازرق|زرقا|زرقاء|كحلي|لبني)$/, ['أزرق', 'كحلي', 'لبني']], ['أخضر', /^(ال)?(اخضر|خضرا|خضراء|زيتي)$/, ['أخضر', 'زيتي']], ['تركواز', /^(ال)?(تركواز|تركوازي|فيروزي|بترولي)$/, ['تركواز']],
  ['وردي', /^(ال)?(وردي|بمبي|بينك|روز|زهري)$/, ['وردي', 'بمبي', 'روز']], ['بني', /^(ال)?(بني|جملي|هافان|كافيه)$/, ['بني', 'جملي']], ['موف', /^(ال)?(موف|بنفسجي|ليلا)$/, ['موف']], ['أصفر', /^(ال)?(اصفر|صفرا|مسطرده)$/, ['أصفر']], ['دهبي', /^(ال)?(دهبي|ذهبي|دهب|ذهب|جولد)$/, ['دهبي']], ['فضي', /^(ال)?(فضي|فضه|سيلفر)$/, ['فضي']],
];
// Different words for the same thing, stems only, already in the search spelling.
const SAME = [['فستان', 'فساتين', 'دريس', 'سواريه'], ['شنط', 'حقيب', 'شنطه'], ['جزم', 'حذاء', 'كعب', 'شوز', 'صندل'], ['ايشارب', 'طرح', 'حجاب', 'سكارف'], ['نضار', 'نظار'], ['خاتم', 'خواتم', 'دبل'], ['حلق', 'حلقان'], ['سلسل', 'سلاسل', 'عقد', 'كوليه'], ['روج', 'ليبستيك', 'احمر شفا'], ['بلوز', 'قميص', 'شيميز', 'توب'], ['عباي', 'عبايه'], ['بنطلون', 'بناطيل', 'جينز']];
const SKIP = new Set('عايزه عايز عاوزه عاوز محتاجه ابغي حاجه حاجات في فى من ب بـ علي على لون لونها لونه و او يكون تكون جنيه جنيها ج ل سعر سعرها سعره بسعر حلو حلوه شيك'.split(' '));
const digits = (s: string) => s.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660)).replace(/(\d)[,،٬](?=\d{3})/g, '$1');

/** Reads "فستان أحمر تحت 1000" the way a shop assistant would: the piece, the colour, the budget. */
export function understand(text: string): Asked {
  const a: Asked = { words: [], got: [] };
  let t = ` ${normalizeAr(digits(text)).replace(/[%_\\()،,.؟?!"']/g, ' ')} `;
  t = t.replace(/ (?:من|بين) (\d+) (?:ل|لـ|الي|لحد|و) ?(\d+) /, (_m, x, y) => { a.min = Math.min(+x, +y); a.max = Math.max(+x, +y); a.got.push(`من ${money(a.min)} لـ ${money(a.max)}`); return ' '; });
  t = t.replace(/ (?:تحت|اقل من|ارخص من|لحد|لغايه|حدود|في حدود|بحد اقصي|مايزيدش عن|ميزانيه) ?(?:ال)?(\d+) /, (_m, x) => { a.max = +x; a.got.push(`لحد ${money(+x)}`); return ' '; });
  t = t.replace(/ (?:فوق|اكتر من|اغلي من|اعلي من) ?(?:ال)?(\d+) /, (_m, x) => { a.min = +x; a.got.push(`من ${money(+x)}`); return ' '; });
  t = t.replace(/ (?:ارخص حاجه|الارخص|ارخص|رخيصه?) /, () => { a.sort = 'low'; a.got.push('الأرخص أولاً'); return ' '; });
  t = t.replace(/ (?:عروض|العروض|عرض|خصم|خصومات|تخفيض|تخفيضات|اوفر) /, () => { a.offers = true; a.got.push('عليها عرض'); return ' '; });
  t = t.replace(/ (?:اوف وايت) /, ' اوفوايت ');
  for (const w of t.split(/\s+/).filter(Boolean)) {
    if (SKIP.has(w)) continue;
    const color = COLORS.find(([, re]) => re.test(w));
    if (color && !a.colors) { a.colors = color[2]; a.got.push(color[0]); continue; }
    const d = DEPARTMENTS.find((x) => normalizeAr(x.name) === w || normalizeAr(x.name) === `ال${w}`);
    if (d) { a.department = d.key; a.got.push(d.name); continue; }
    const stem = w.length > 4 && w.startsWith('ال') ? w.slice(2) : w;
    const same = SAME.find((l) => l.some((x) => stem.startsWith(x) || (stem.length > 3 && x.startsWith(stem))));
    a.words.push(same ? [...new Set([stem, ...same])] : [stem]);
  }
  return a;
}
