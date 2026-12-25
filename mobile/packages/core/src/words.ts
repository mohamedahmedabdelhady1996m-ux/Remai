import { EN, normalizeAr } from './lang';
import type { Order, Product } from './types';

/*
 * What owners type is Arabic: names, colours, categories. This is how a customer reading English sees it:
 *   1. the English the owner wrote, when there is any (kept under the Arabic description, see `english`);
 *   2. otherwise a translation made of the words below, when every word of the name is known;
 *   3. otherwise the Arabic as it is. A half-translated name is never shown.
 */

/** Whole names: governorates, the ready-made categories, reasons and kinds of expense. */
const NAMES: Record<string, string> = {
  'القاهرة': 'Cairo', 'الجيزة': 'Giza', 'القليوبية': 'Qalyubia', 'الإسكندرية': 'Alexandria', 'البحيرة': 'Beheira', 'مطروح': 'Matrouh', 'دمياط': 'Damietta', 'الدقهلية': 'Dakahlia', 'كفر الشيخ': 'Kafr El Sheikh',
  'الغربية': 'Gharbia', 'المنوفية': 'Monufia', 'الشرقية': 'Sharqia', 'بورسعيد': 'Port Said', 'الإسماعيلية': 'Ismailia', 'السويس': 'Suez', 'شمال سيناء': 'North Sinai', 'جنوب سيناء': 'South Sinai', 'بني سويف': 'Beni Suef',
  'الفيوم': 'Fayoum', 'المنيا': 'Minya', 'أسيوط': 'Assiut', 'الوادي الجديد': 'New Valley', 'سوهاج': 'Sohag', 'قنا': 'Qena', 'الأقصر': 'Luxor', 'أسوان': 'Aswan', 'البحر الأحمر': 'Red Sea',
  'فساتين': 'Dresses', 'بلوزات وتيشرتات': 'Tops and T-shirts', 'بناطيل وجينز': 'Trousers and jeans', 'عبايات وإسدالات': 'Abayas', 'طرح وإيشاربات': 'Scarves', 'ملابس رياضية': 'Activewear', 'ملابس نوم': 'Sleepwear', 'ملابس بنات': 'Girls',
  'خواتم': 'Rings', 'عقود': 'Necklaces', 'أساور': 'Bracelets', 'حلقان': 'Earrings', 'أطقم': 'Sets', 'نضارات': 'Sunglasses', 'كعب': 'Heels', 'صنادل وفلات': 'Sandals and flats', 'كوتشي': 'Sneakers', 'شنط': 'Bags', 'عطور': 'Perfume', 'ميك أب': 'Makeup',
  'المقاس مش مناسب': 'The size is not right', 'فيها عيب': 'It has a defect', 'مختلفة عن الصورة': 'It differs from the photo', 'غيّرت رأيي': 'Changed their mind',
  'شركة الشحن': 'Shipping company', 'تغليف': 'Packaging', 'إعلانات': 'Ads', 'مرتبات': 'Salaries', 'إيجار': 'Rent', 'مصاريف تانية': 'Other costs',
};
const SAMPLES: Record<string, [string, string]> = {
  'فستان ستان نبيتي': ['Burgundy satin dress', 'Heavy satin that falls softly, with a gathered waist and full sleeves caught at the cuff. Fully lined.'],
  'عباية كتان مطرّزة': ['Embroidered linen abaya', 'Light linen for day and evening, with gold embroidery on the sleeves. Opens at the front with hidden snaps.'],
  'خاتم زيركون وردي': ['Pink zircon ring', 'A pink zircon in a halo of small stones, gold plated.'],
  'شنطة يد بقفل دهبي': ['Handbag with gold clasp', 'Structured shape with a short handle and a removable shoulder strap. Zipped pocket inside.'],
  'كعب ستيليتو بيج': ['Beige stiletto heels', '8 cm heel with a cushioned insole, in a shade that goes with everything.'],
  'سلسلة لؤلؤة': ['Pearl necklace', 'A fine chain with a single pearl. 42 cm long, extends by 5 cm.'],
  'فستان شيفون تركواز': ['Turquoise chiffon dress', 'Layers of chiffon that move with you, wide sleeves and an elastic waist.'],
  'عباية سوداء مفتوحة': ['Open black abaya', 'Black crepe with a straight cut, worn open over any outfit.'],
  'عقد سلاسل طبقات': ['Layered chain necklace', 'Three chains in one piece, with a medallion. Gold plated.'],
  'شنطة جلد هافان': ['Tan leather bag', 'Grained leather with a short handle and a gold clasp. Structured shape, zipped pocket inside.'],
  'فستان قطيفة نبيتي': ['Burgundy velvet dress', 'Ribbed velvet with pockets, falls below the knee.'],
  'طرحة شيفون وردي': ['Pink chiffon scarf', 'Soft chiffon that stays in place, 75 by 190 cm.'],
  'غوايش دهبي': ['Gold bangles', 'A set of bangles to wear together or one at a time.'],
  'حلق قمر': ['Crescent earrings', 'A gold-plated crescent with a zircon, light enough to wear all day.'],
  'قميص أبيض كلاسيك': ['Classic white shirt', 'Cotton with a relaxed cut, worn tucked in or out.'],
  'روج مات روز': ['Matte rose lipstick', 'A natural rose shade that lasts.'],
  'طقم روج وبودرة': ['Lipstick and powder set', 'Three lipstick shades and a pressed powder with a mirror, in one set.'],
  'نضارة شمس دايرة': ['Round sunglasses', 'Thin metal frame with green lenses.'],
  'خاتم سوليتير': ['Solitaire ring', 'A large zircon in a halo, with stones along the band.'],
  'أسورة سلسلة': ['Chain bracelet', 'A chain of links with a secure clasp.'],
  'بونشو كروشيه': ['Crochet poncho', 'Crochet with a fringe, one size.'],
  'كعب مشجّر': ['Floral heels', 'Floral fabric with a 10 cm heel.'],
  // The store's first pieces, added before the owner app wrote English by itself.
  'توينز ستانلس ستيل أصلي | أناقة تليق بإطلالاتكِ المميّزة': ['Royal emerald-cut ring and band set', 'A genuine stainless steel twin set: a regal ring with a rectangular stone in a sparkling halo, and a matching band. Lasting shine, high-quality metal that keeps its colour, and details that give you an elegant presence on every occasion. Reserve your size now.'],
  'خاتم بتصميم دائري بارز مرصع بفصوص دقيقة وحلقة باجيت لامعة في المنتصف، يجمع بين دفء الذهب وبريق التفاصيل.': ['Raised round ring with baguette halo', 'High-quality gold plating that resists rust and keeps its colour. One piece is all your look needs. Order it now!'],
  'خاتم بتصميم المسمار الأيقوني الملتف، مرصع بالكامل بفصوص دقيقة بتعكس الإضاءة بلمعة راقية بتليق مع لبسك اليومي أو خروجاتك': ['Wraparound nail ring with pavé stones', 'The nail ring in high-quality, rust-proof gold plating, set with stones that sparkle like diamonds. Perfect for a morning out with your coffee or for your evening occasions.'],
  'خاتم بتصميم دائري بارز ومميز، يجمع بين بريق الفصوص الدقيقة وتفريغات هندسية ذهبية متداخلة .': ['Round pavé ring with gold openwork', 'Looking for a luxurious ring that passes for real gold? This is the one. High-quality, rust-proof gold plating in a round design set with sparkling stones and very chic gold openwork. Eye-catching, elegant, and its colour stays true.'],
  'لو بتحبي القطع الفخمة اللي بتبان من بعيد.. الخاتم ده ليكي! ✨': ['Statement pavé ring with woven gold frame', 'A genuine gold-plated, rust-proof ring with a surface of stones that sparkle like diamonds and a woven gold frame. Chic, striking, and its colour stays with you all the time.'],
  'كلمة بتحلي طلتك وتحميكي ✨ سلسلة بتصميم خط عربي راقي مكتوب عليها "ما شاء الله"، قطعة رقيقة بتخطف العين وتليق على كل لبسك.': ['“Mashallah” Arabic calligraphy necklace', 'Made of fine stainless steel that resists rust. Made for everyday wear, with no change in colour.'],
  'أحلى هدية توثّق مشاعرك.. ومن غير كلام كتير ✨ سلسلة بتصميم رومانسي رقيق ولد وبنت مع قلب لامع مرصع بفصوص براقة بتخطف العين': ['Boy and girl necklace with sparkling heart', 'Looking for a chic, meaningful gift that lasts a lifetime? This is the right choice. A genuine rust-proof stainless steel necklace with a boy and girl pendant set with sparkling stones, in a velvet box and a luxurious Remai bag. A gift ready to delight at first sight.'],
  'خاتم ذهبي مفتوح بفصوص دائرية لامعة أضيفي لمسة من الفخامة الهادئة لمجموعتك مع هذا الخاتم العصري.': ['Open gold ring with round sparkling stones', 'Elegance that suits your hand, without worrying about the colour changing. A genuine rust-proof stainless steel ring in an open round design, with stones that sparkle like diamonds. Ideal if you want a quiet, luxurious piece that lasts.'],
  'سلسة ستايلس عالي الجودة غير قابل للصدى': ['Rust-proof stainless steel necklace', 'Limited quantity.'],
};

/** English = the Arabic words for it, as `normalizeAr` spells them. What a thing is, then what it can be like. */
const WORDS = `
dress=فستان,دريس;evening dress=سواريه,فستان سواريه;blouse=بلوزه;top=توب;T-shirt=تيشرت,تيشيرت,تي شيرت;shirt=قميص,شيميز;trousers=بنطلون,بنطال;jeans=جينز,بنطلون جينز;leggings=ليجن,ليجنز;skirt=جيبه,جونله,تنوره;abaya=عبايه;isdal=اسدال;kaftan=قفطان;kimono=كيمونو;cardigan=كارديجان;
jacket=جاكت,جاكيت;blazer=بليزر;coat=بالطو,معطف;pullover=بلوفر,بلوفير;sweater=سويتر;hoodie=هودي;sweatshirt=سويت شيرت;vest=فيست;jumpsuit=جامبسوت,سالوبيت;suit=بدله;pyjamas=بيجامه,بجامه;robe=روب;nightgown=قميص نوم;swimsuit=مايوه;burkini=بوركيني;bodysuit=بودي;poncho=بونشو;shorts=شورت;tunic=تونيك;underskirt=بطانه;
scarf=طرحه,ايشارب,سكارف,اسكارف,كوفيه;hijab=حجاب;shawl=شال;turban=توربان,تربون;bandana=بندانه;belt=حزام;gloves=جوانتي;socks=شراب;hat=برنيطه,قبعه;cap=كاب;
ring=خاتم,دبله;necklace=عقد,كوليه,سلسله;chain=سلاسل;bracelet=اسوره,انسيال,براسليت;bangle=غويشه;bangles=غوايش;earrings=حلق,حلقان;anklet=خلخال;pendant=دلايه,تعليقه;brooch=بروش;watch=ساعه;sunglasses=نضاره,نضاره شمس,نظاره,نظاره شمس;glasses=نضاره طبيه;hair clip=توكه,بنسه;headband=طوق;crown=تاج;keychain=ميداليه;
bag=شنطه,حقيبه;handbag=شنطه يد;backpack=شنطه ضهر,باك باك;crossbody bag=كروس,شنطه كروس;tote bag=توت باج;clutch=كلاتش;wallet=محفظه;makeup bag=شنطه ميك اب;
shoes=جزمه,حذاء,شوز;heels=كعب,جزمه كعب;sandals=صندل,صنادل;flats=فلات,بالرينا;boots=بوت;half boots=هاف بوت;sneakers=كوتشي;slippers=شبشب;loafers=لوفر;mules=ميول;
perfume=عطر,برفان,برفيوم;body mist=بودي ميست;lipstick=روج,ليبستيك,احمر شفاه;lip gloss=جلوس,ليب جلوس;mascara=ماسكرا;eyeliner=ايلاينر;foundation=فاونديشن;powder=بودره;blusher=بلاشر,بلشر;concealer=كونسيلر;highlighter=هايلايتر;eyeshadow=ايشادو,باليت;nail polish=مانيكير;cream=كريم;serum=سيروم;body lotion=لوشن;brush=فرشه;brushes=فرش;makeup=ميك اب;soap=صابون;mirror=مرايه;box=بوكس,علبه;gift=هديه;set=طقم,سيت;outfit=اوتفيت;
black=اسود,سودا,سوداء,سوده;white=ابيض,بيضا,بيضاء;off-white=اوف وايت;cream=كريمي,سكري;beige=بيج;navy=كحلي;blue=ازرق,زرقا,زرقاء;light blue=لبني,سماوي;red=احمر,حمرا,حمراء;burgundy=نبيتي,عنابي;pink=وردي,بمبي,بينك,زهري;fuchsia=فوشيا;rose=روز;green=اخضر,خضرا,خضراء;olive=زيتي;mint=منت,مينت;turquoise=تركواز,فيروزي;teal=بترولي;brown=بني,بنيه;tan=جملي,هافان;coffee=كافيه;grey=رمادي,رصاصي;purple=بنفسجي;mauve=موف;lilac=ليلا,لافندر;yellow=اصفر,صفرا,صفراء;mustard=مسطرده;orange=برتقالي,اورانج;coral=مرجاني;gold=دهبي,ذهبي,دهبيه,ذهبيه,جولد,دهب,ذهب;silver=فضي,فضيه,سيلفر,فضه;rose gold=روز جولد;transparent=شفاف;multicolour=ملون,ملونه,الوان;
satin=ستان,ساتان;silk=حرير;chiffon=شيفون;linen=كتان;cotton=قطن;velvet=قطيفه;crepe=كريب;leather=جلد;faux leather=جلد صناعي;suede=شمواه;lace=دانتيل,جبير;tulle=تل;organza=اورجانزا;wool=صوف;knit=تريكو;crochet=كروشيه;fur=فرو;denim=دنيم;jersey=جيرسي;lycra=ليكرا;metal=معدن;stainless steel=ستانلس,ستانلس ستيل;pearl=لؤلؤ,لؤلؤه,لولو,لولي;pearls=لؤلؤات;zircon=زيركون;crystal=كريستال;stones=فصوص,احجار;stone=فص,حجر;sequin=ترتر,باييت;beaded=خرز;plated=مطلي;
long=طويل,طويله;short=قصير,قصيره;midi=ميدي;maxi=ماكسي;mini=ميني;wide=واسع,واسعه;oversized=اوفر سايز;loose=مريح,مريحه;slim=سليم;tight=ضيق,ضيقه;high-waisted=هاي ويست;straight=مستقيم;wide-leg=وايد ليج;charleston=شارلستون;palazzo=بلازو;cargo=كارجو;open=مفتوح,مفتوحه;closed=مقفول,مقفوله;wrap=لف;pleated=بليسيه,بكسر;cloche=كلوش;ruffled=كشكش;off-shoulder=اوف شولدر;sleeveless=كت;backless=ضهر مفتوح;
embroidered=مطرز,مطرزه;printed=مطبوع,مطبوعه;floral=مشجر,مشجره,ورد,منقوش بالورد;plain=ساده;striped=مقلم,مقلمه;checked=كاروه,كاروهات;polka dot=منقط,منقطه;leopard=تايجر,ليوبارد;patterned=منقوش,منقوشه;quilted=كابيتونيه;layered=طبقات;braided=ضفيره;
classic=كلاسيك,كلاسيكي,كلاسيكيه;casual=كاجوال;elegant=شيك,انيق,انيقه;simple=بسيط,بسيطه,سمبل;modern=مودرن;vintage=فينتاج;new=جديد,جديده;sport=سبور,رياضي,رياضيه;summer=صيفي,صيفيه;winter=شتوي,شتويه;spring=ربيعي;evening=سهره,سهرات;wedding=فرح,زفاف;bridal=عروسه;prayer=صلاه;home=بيتي;daily=يومي;work=عملي,عمليه;girls'=بناتي,بنات;women's=حريمي;kids'=اطفال;luxury=فخم,فخمه;original=اصلي,اصليه;handmade=هاند ميد,يدوي;light=خفيف,خفيفه;heavy=تقيل,تقيله;soft=ناعم,ناعمه;matte=مات;shiny=لامع,لامعه;large=كبير,كبيره;small=صغير,صغيره;medium=وسط;round=داير,دايره,مدور;square=مربع,مربعه;thin=رفيع,رفيعه;adjustable=قابل للتعديل;two-piece=قطعتين;three-piece=تلات قطع;
stiletto=ستيليتو;block=عريض;wedge=ويدج;platform=بلاتفورم;solitaire=سوليتير;twins=توينز;butterfly=فراشه;heart=قلب;star=نجمه;crescent=قمر,هلال;flower=ورده;bow=فيونكه;snake=تعبان;
sleeves=اكمام,كم;long sleeves=كم طويل;short sleeves=نص كم;collar=ياقه;V-neck=في نك;pockets=جيوب;pocket=جيب;buttons=زراير;zip=سوسته;clasp=قفل;handle=يد,ايد;strap=حزام كتف;hood=كابيشو,كابيشون;lining=مبطن;fringe=شراشيب;chain strap=يد سلسله;
one size=مقاس واحد,فري سايز,وان سايز;cm=سم;ml=مل`;

const DATA = new Map<string, string>(), names = new Map(Object.entries(NAMES).map(([k, v]) => [normalizeAr(k), v])), samples = new Map(Object.entries(SAMPLES).map(([k, v]) => [normalizeAr(k), v]));
for (const e of WORDS.replace(/\n/g, '').split(';')) { const [en, ar] = e.split('='); for (const w of ar.split(',')) if (!DATA.has(w)) DATA.set(w, en); }

/** Said with "with": a dress with long sleeves. */
const PART = /^(long |short )?sleeves$|^(collar|V-neck|pockets?|buttons|zip|clasp|handle|strap|hood|lining|fringe|chain strap)$/;
const word = (w: string) => DATA.get(w) ?? (w.length > 4 && w.startsWith('ال') ? DATA.get(w.slice(2)) : undefined);

/** "شنطة يد سودا بقفل دهبي" -> "Black handbag with gold clasp". Nothing when a word of it is not known. */
export function translate(text: string): string | undefined {
  const whole = normalizeAr(text).replace(/\s+/g, ' ');
  if (!whole || !/[\u0600-\u06FF]/.test(whole)) return text.trim() || undefined;
  const known = samples.get(whole)?.[0] ?? names.get(whole);
  if (known) return known;
  const w = whole.replace(/[،,.()]/g, ' ').split(/\s+/).filter(Boolean), parts: { join: string; head: string; more: string[] }[] = [];
  let join = '';
  for (let i = 0; i < w.length;) {
    let en: string | undefined, n = 0;
    for (n = Math.min(3, w.length - i); n > 0; n--) if ((en = word(w.slice(i, i + n).join(' ')))) break; // the longest known expression first
    if (!en && (w[i] === 'من' || w[i] === 'مع' || w[i] === 'و')) { if (w[i] !== 'من') join = w[i] === 'مع' ? ' with ' : ' and '; i++; continue; }
    if (!en && /^[\u0600-\u06FF]/.test(w[i]) && /^[بو]./.test(w[i])) { // "with a clasp", "and a belt"
      for (n = Math.min(3, w.length - i); n > 0; n--) if ((en = word(w.slice(i, i + n).join(' ').slice(1)))) break;
      if (en) join = w[i][0] === 'ب' ? ' with ' : ' and ';
    }
    if (!en && !/[\u0600-\u06FF]/.test(w[i])) { // a number or a Latin word stays, with its unit
      n = 1; en = w[i]; if (/^\d+$/.test(en) && ['سم', 'مل'].includes(w[i + 1])) { en += ` ${word(w[i + 1])}`; n = 2; }
    }
    if (!en) return undefined;
    if (!join && parts.length && PART.test(en)) join = ' with ';
    if (join || !parts.length) { parts.push({ join: parts.length ? join : '', head: en, more: [] }); join = ''; } else parts[parts.length - 1].more.unshift(en); // English puts what it is like first
    i += n;
  }
  const out = parts.map((p) => p.join + [...p.more, p.head].join(' ')).join('');
  return out ? out[0].toUpperCase() + out.slice(1) : undefined;
}

/** A colour, size, category or governorate, in the customer's language. */
export const say = (text: string) => (EN ? translate(text) ?? text : text);

/** The Arabic words of the store for an English word a customer searches for. */
export function arabicFor(en: string): string[] {
  const one = en.length < 4 ? en : /(ss|sh|ch|x)es$/.test(en) ? en.slice(0, -2) : /[^s]s$/.test(en) ? en.slice(0, -1) : en;
  return [...DATA].filter(([, e]) => { const x = e.toLowerCase(); return x === en || x === one || x === `${one}s` || x.endsWith(` ${one}`); }).map(([ar]) => ar);
}

// ------------------------------------------------------------------ the English the owner writes
/* It is kept at the end of the Arabic text, after a line of its own, so the database stays as it is and the search finds both. */
const MARK = /\s*\n?\[EN\] ?/;
/** The Arabic text, and the English name and text under it. */
export function english(text: string): { ar: string; name: string; en: string } {
  const [ar, ...more] = text.split(MARK), rest = more.join(' '), at = rest.indexOf('\n');
  return { ar: ar.trim(), name: (at < 0 ? rest : rest.slice(0, at)).trim(), en: at < 0 ? '' : rest.slice(at + 1).trim() };
}
export function withEnglish(ar: string, name: string, en: string) {
  const text = ar.trim();
  if (!name.trim() && !en.trim()) return text;
  const head = `${text}\n[EN] ${name.trim().replace(/\s+/g, ' ')}`;
  return [`${head}\n${en.trim()}`, head, text].find((x) => x.length <= 2000)!.trim(); // what the database holds
}

/** A product with its name and description as this customer should read them. */
export function localize<P extends Pick<Product, 'name' | 'description'>>(p: P): P {
  const x = english(p.description);
  if (!EN) return { ...p, description: x.ar };
  const sample = samples.get(normalizeAr(p.name).replace(/\s+/g, ' '));
  return { ...p, name: x.name || translate(p.name) || p.name, description: x.en || (sample ? sample[1] : x.ar) };
}
/** An order keeps the Arabic names it was placed with. `now`: those products as they read today. */
export const localizeOrder = (o: Order, now: Pick<Product, 'id' | 'name'>[]): Order => (EN ? { ...o, shop_order_items: o.shop_order_items.map((i) => ({ ...i, name: now.find((p) => p.id === i.product_id)?.name ?? say(i.name) })) } : o);
/** Text the owner may have left in Arabic only: it still reads from the right. */
export const arabicText = (s: string) => EN && /[\u0600-\u06FF]/.test(s);
