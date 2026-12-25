import { DEMO, DEMO_PHOTO, PHOTO_BUCKET, SAMPLE_PHOTOS, SUPABASE_URL } from './config';

const LRM = '\u200e'; // keeps signs and codes readable inside Arabic text

export function num(n: number) {
  const r = Math.round(Math.abs(n) * 100) / 100;
  const [i, f] = (Number.isInteger(r) ? String(r) : r.toFixed(2)).split('.');
  const s = i.replace(/\B(?=(\d{3})+$)/g, ',') + (f ? `.${f}` : '');
  return n < 0 && r > 0 ? `${LRM}-${s}` : s;
}
export const money = (n: number) => `${num(n)} ج.م`;
export const ltr = (s: string) => `${LRM}${s}${LRM}`;

/** Accepts Arabic or Latin digits, and an Arabic decimal mark. */
export const latinDigits = (s: string) =>
  s.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660)).replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x6f0)).replace(/٫/g, '.');
export function toNumber(s: string): number | null {
  const t = latinDigits(s).replace(/[,\s٬]/g, '');
  return /^\d+(\.\d{1,2})?$/.test(t) ? Number(t) : null;
}
export const normalizeAr = (s: string) =>
  s.toLowerCase().replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').trim();

const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
export const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
export function day(iso: string) {
  const d = new Date(iso);
  const now = new Date();
  const mid = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((mid(now) - mid(d)) / 86_400_000);
  if (diff === 0) return 'النهارده';
  if (diff === 1) return 'امبارح';
  return `${d.getDate()} ${MONTHS[d.getMonth()]}${d.getFullYear() === now.getFullYear() ? '' : ` ${d.getFullYear()}`}`;
}
export function dayTime(iso: string) {
  const d = new Date(iso);
  const h = d.getHours();
  return `${day(iso)}، ${h % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')} ${h < 12 ? 'ص' : 'م'}`;
}

/** Phones keep the sample photographs: raise it when they change. */
const SAMPLES = 7;
/** Photos are stored as "<id>.jpg" plus a small "<id>_s.jpg" used in lists. */
export function photo(path: string, small = false) {
  if (/^(https?|file|blob|data|content):/.test(path)) return path;
  const file = small ? path.replace(/(\.\w+)$/, '_s$1') : path;
  if (file.startsWith('sample/')) return `${SAMPLE_PHOTOS}/${file.slice(7)}?v=${SAMPLES}`;
  return DEMO ? localStorage.getItem(DEMO_PHOTO + file) ?? `/photos/${file}?v=${SAMPLES}` : `${SUPABASE_URL}/storage/v1/object/public/${PHOTO_BUCKET}/${file}`;
}

/** Egyptian mobile to the form wa.me expects. */
export const waLink = (phone: string, text = '') => {
  const d = latinDigits(phone).replace(/\D/g, '');
  const intl = d.startsWith('20') ? d : d.startsWith('0') ? `2${d}` : d;
  return `https://wa.me/${intl}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
};

const ERRORS: Record<string, string> = {
  SIGN_IN_REQUIRED: 'سجّلي الدخول الأول وجرّبي تاني.',
  STORE_CLOSED: 'المتجر مقفول دلوقتي ومش بيستقبل طلبات.',
  BAD_NAME: 'اكتبي الاسم بالكامل.',
  BAD_PHONE: 'رقم الموبايل لازم يكون 11 رقم ويبدأ بـ 010 أو 011 أو 012 أو 015.',
  BAD_ADDRESS: 'اكتبي العنوان بالتفصيل: الشارع ورقم العمارة والدور.',
  BAD_ZONE: 'اختاري المحافظة.',
  BAD_CART: 'فيه كمية مش مظبوطة في السلة. راجعيها وجرّبي تاني.',
  ITEM_GONE: 'فيه قطعة في السلة مابقتش متاحة. راجعي السلة.',
  TOO_MANY_ORDERS: 'اتعمل طلبات كتير في وقت قصير. جرّبي بعد ساعة أو كلّمينا.',
  COUPON_INVALID: 'الكود ده مش شغال أو انتهى.',
  PRICE_CHANGED: 'السعر أو الشحن اتغيّر. حدّثنا الإجمالي، راجعيه وأكّدي تاني.',
  TOO_LATE: 'الطلب اتحرك خلاص ومش هينفع يتلغي من هنا. كلّمينا.',
  ORDER_OPEN: 'عندك طلب أو مرتجع لسه مفتوح. الحساب يتمسح بعد ما يخلص.',
  NOT_DELIVERED: 'المرتجع بيتفتح بعد استلام الطلب.',
  RETURN_EXPIRED: 'مدة الاستبدال والاسترجاع خلصت.',
  BAD_QTY: 'الكمية أكبر من المتاح.',
  NOT_ALLOWED: 'حسابك مالوش صلاحية للخطوة دي.',
  NOT_FOUND: 'مش لاقيين ده. حدّث الصفحة وجرّب تاني.',
  BAD_STEP: 'الحالة اتغيرت من جهاز تاني. حدّث الصفحة.',
  ACCOUNTS_CLOSED: 'ده داخل في حساب اتقفل خلاص، فمش هينفع يتغيّر.',
  NO_SUCH_USER: 'الإيميل ده مش في الفريق.',
  BAD_PAY: 'طريقة الدفع دي مش متاحة دلوقتي. اختاري طريقة تانية.',
  PAID_ORDER: 'الطلب ده فلوسه وصلت، فصاحبة المتجر بس اللي تلغيه وترجّع الفلوس.',
  BAD_CODE: 'الكود مش صح أو انتهى. راجع الإيميل والكود، أو اطلب كود جديد.',
  BAD_PASSWORD: 'كلمة السر لازم تكون 8 حروف أو أرقام على الأقل.',
  BAD_EMAIL: 'الإيميل مش مكتوب صح.',
  EMAIL_TAKEN: 'الإيميل ده عليه حساب. سجّلي دخول بيه.',
  same_password: 'دي نفس كلمة السر الحالية. اختار واحدة تانية.',
  NOT_YOURSELF: 'مش هينفع تغيّر صلاحية حسابك انت.',
  BAD_VARIANTS: 'ضيف مقاس أو لون واحد على الأقل.',
  DEMO_PHOTO: 'نسخة التجربة مفيهاش مكان لصور أكتر.',
  invalid_credentials: 'الإيميل أو كلمة السر مش صح.',
  email_not_confirmed: 'فعّلي الحساب من الرسالة اللي وصلت على الإيميل الأول.',
  email_exists: 'الإيميل ده عليه حساب. سجّلي دخول بيه.',
  user_already_exists: 'الإيميل ده عليه حساب. سجّلي دخول بيه.',
  weak_password: 'كلمة السر ضعيفة. استخدمي 8 حروف وأرقام على الأقل.',
  over_email_send_rate_limit: 'اتبعتت رسايل كتير. جرّبي بعد ساعة.',
  over_request_rate_limit: 'محاولات كتير ورا بعض. استنّي شوية وجرّبي.',
  '23505': 'موجود قبل كده بنفس الاسم أو الكود.',
};
export function errorText(e: unknown): string {
  const x = (e ?? {}) as { message?: string; code?: string; details?: string; name?: string };
  const m = x.message ?? '';
  if (m === 'OUT_OF_STOCK') {
    try {
      const d = JSON.parse(x.details ?? '');
      return d.left > 0 ? `فاضل ${d.left} بس من "${d.name}". قلّلي الكمية.` : `"${d.name}" خلصت بالمقاس ده. شيليها من السلة.`;
    } catch { return 'فيه قطعة خلصت من المخزون.'; }
  }
  if (m === 'COUPON_MIN') return `الكود ده للطلبات من ${money(Number(x.details))} وأكتر.`;
  if (ERRORS[m]) return ERRORS[m];
  if (x.code && ERRORS[x.code]) return ERRORS[x.code];
  if (/fetch|network/i.test(m) || x.name === 'AuthRetryableFetchError') return 'مفيش اتصال بالإنترنت. اتأكد من الشبكة وجرّب تاني.';
  return 'حصلت مشكلة ومقدرناش نكمّل. جرّب تاني.';
}
