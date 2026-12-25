import { EN, tr } from './lang';
import { say } from './words';
import { DEMO, DEMO_PHOTO, PHOTO_BUCKET, SAMPLE_PHOTOS, SUPABASE_URL } from './config';

const LRM = '\u200e'; // keeps signs and codes readable inside Arabic text

export function num(n: number) {
  const r = Math.round(Math.abs(n) * 100) / 100;
  const [i, f] = (Number.isInteger(r) ? String(r) : r.toFixed(2)).split('.');
  const s = i.replace(/\B(?=(\d{3})+$)/g, ',') + (f ? `.${f}` : '');
  return n < 0 && r > 0 ? `${LRM}-${s}` : s;
}
export const money = (n: number) => (EN ? `EGP ${num(n)}` : `${num(n)} ج.م`);
export const ltr = (s: string) => `${LRM}${s}${LRM}`;

/** Accepts Arabic or Latin digits, and an Arabic decimal mark. */
export const latinDigits = (s: string) =>
  s.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660)).replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x6f0)).replace(/٫/g, '.');
export function toNumber(s: string): number | null {
  const t = latinDigits(s).replace(/[,\s٬]/g, '');
  return /^\d+(\.\d{1,2})?$/.test(t) ? Number(t) : null;
}

const MONTHS = tr(['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'],
  ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']);
export const DAYS = EN ? ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] : ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
export function day(iso: string) {
  const d = new Date(iso);
  const now = new Date();
  const mid = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((mid(now) - mid(d)) / 86_400_000);
  if (diff === 0) return tr('النهارده', 'Today');
  if (diff === 1) return tr('امبارح', 'Yesterday');
  return `${d.getDate()} ${MONTHS[d.getMonth()]}${d.getFullYear() === now.getFullYear() ? '' : ` ${d.getFullYear()}`}`;
}
export function dayTime(iso: string) {
  const d = new Date(iso);
  const h = d.getHours();
  return `${day(iso)}${tr('، ', ', ')}${h % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')} ${h < 12 ? tr('ص', 'am') : tr('م', 'pm')}`;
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
  SIGN_IN_REQUIRED: tr('سجّلي الدخول الأول وجرّبي تاني.', 'Sign in first, then try again.'),
  STORE_CLOSED: tr('المتجر مقفول دلوقتي ومش بيستقبل طلبات.', 'The store is closed right now and is not taking orders.'),
  BAD_NAME: tr('اكتبي الاسم بالكامل.', 'Enter your full name.'),
  BAD_PHONE: tr('رقم الموبايل لازم يكون 11 رقم ويبدأ بـ 010 أو 011 أو 012 أو 015.', 'The mobile number must be 11 digits and start with 010, 011, 012 or 015.'),
  BAD_ADDRESS: tr('اكتبي العنوان بالتفصيل: الشارع ورقم العمارة والدور.', 'Enter the full address: street, building and floor.'),
  BAD_ZONE: tr('اختاري المحافظة.', 'Choose your governorate.'),
  BAD_CART: tr('فيه كمية مش مظبوطة في السلة. راجعيها وجرّبي تاني.', 'A quantity in your bag is not right. Check it and try again.'),
  ITEM_GONE: tr('فيه قطعة في السلة مابقتش متاحة. راجعي السلة.', 'A piece in your bag is no longer available. Check your bag.'),
  TOO_MANY_ORDERS: tr('اتعمل طلبات كتير في وقت قصير. جرّبي بعد ساعة أو كلّمينا.', 'Too many orders in a short time. Try again in an hour, or contact us.'),
  COUPON_INVALID: tr('الكود ده مش شغال أو انتهى.', 'This code is not valid or has expired.'),
  PRICE_CHANGED: tr('السعر أو الشحن اتغيّر. حدّثنا الإجمالي، راجعيه وأكّدي تاني.', 'A price or the shipping has changed. We updated the total: check it and confirm again.'),
  TOO_LATE: tr('الطلب اتحرك خلاص ومش هينفع يتلغي من هنا. كلّمينا.', 'This order has already moved on and can’t be cancelled here. Contact us.'),
  ORDER_OPEN: tr('عندك طلب أو مرتجع لسه مفتوح. الحساب يتمسح بعد ما يخلص.', 'You have an order or a return that is still open. The account can be deleted once it is finished.'),
  NOT_DELIVERED: tr('المرتجع بيتفتح بعد استلام الطلب.', 'You can ask for a return once the order is delivered.'),
  RETURN_EXPIRED: tr('مدة الاستبدال والاسترجاع خلصت.', 'The time for returns has passed.'),
  BAD_QTY: tr('الكمية أكبر من المتاح.', 'That is more than we have.'),
  NOT_ALLOWED: tr('حسابك مالوش صلاحية للخطوة دي.', 'Your account can’t do this.'),
  NOT_FOUND: tr('مش لاقيين ده. حدّث الصفحة وجرّب تاني.', 'We couldn’t find this. Refresh the page and try again.'),
  BAD_STEP: tr('الحالة اتغيرت من جهاز تاني. حدّث الصفحة.', 'This changed on another device. Refresh the page.'),
  ACCOUNTS_CLOSED: tr('ده داخل في حساب اتقفل خلاص، فمش هينفع يتغيّر.', 'This is part of accounts already closed, so it can’t be changed.'),
  NO_SUCH_USER: tr('الإيميل ده مش في الفريق.', 'This email is not on the team.'),
  BAD_PAY: tr('طريقة الدفع دي مش متاحة دلوقتي. اختاري طريقة تانية.', 'This way to pay is not available right now. Choose another.'),
  PAID_ORDER: tr('الطلب ده فلوسه وصلت، فصاحبة المتجر بس اللي تلغيه وترجّع الفلوس.', 'This order is paid, so only the store owner can cancel it and refund.'),
  BAD_CODE: tr('الكود مش صح أو انتهى. راجع الإيميل والكود، أو اطلب كود جديد.', 'The code is wrong or has expired.'),
  BAD_PASSWORD: tr('كلمة السر لازم تكون 8 حروف أو أرقام على الأقل.', 'The password must be at least 8 letters or numbers.'),
  BAD_EMAIL: tr('الإيميل مش مكتوب صح.', 'This email address is not written correctly.'),
  EMAIL_TAKEN: tr('الإيميل ده عليه حساب. سجّلي دخول بيه.', 'This email already has an account. Sign in with it.'),
  same_password: tr('دي نفس كلمة السر الحالية. اختار واحدة تانية.', 'This is already your password. Choose another.'),
  NOT_YOURSELF: tr('مش هينفع تغيّر صلاحية حسابك انت.', 'You can’t change your own role.'),
  BAD_VARIANTS: tr('ضيف مقاس أو لون واحد على الأقل.', 'Add at least one size or colour.'),
  DEMO_PHOTO: tr('نسخة التجربة مفيهاش مكان لصور أكتر.', 'The trial version has no room for more photos.'),
  invalid_credentials: tr('الإيميل أو كلمة السر مش صح.', 'The email or password is wrong.'),
  email_not_confirmed: tr('فعّلي الحساب من الرسالة اللي وصلت على الإيميل الأول.', 'Confirm your account from the email we sent you first.'),
  email_exists: tr('الإيميل ده عليه حساب. سجّلي دخول بيه.', 'This email already has an account. Sign in with it.'),
  user_already_exists: tr('الإيميل ده عليه حساب. سجّلي دخول بيه.', 'This email already has an account. Sign in with it.'),
  weak_password: tr('كلمة السر ضعيفة. استخدمي 8 حروف وأرقام على الأقل.', 'This password is weak. Use at least 8 letters and numbers.'),
  over_email_send_rate_limit: tr('اتبعتت رسايل كتير. جرّبي بعد ساعة.', 'Too many emails were sent. Try again in an hour.'),
  over_request_rate_limit: tr('محاولات كتير ورا بعض. استنّي شوية وجرّبي.', 'Too many attempts. Wait a little and try again.'),
  '23505': tr('موجود قبل كده بنفس الاسم أو الكود.', 'This name or code already exists.'),
};
export function errorText(e: unknown): string {
  const x = (e ?? {}) as { message?: string; code?: string; details?: string; name?: string };
  const m = x.message ?? '';
  if (m === 'OUT_OF_STOCK') {
    try {
      const d = JSON.parse(x.details ?? '');
      const name = say(d.name);
      return d.left > 0 ? tr(`فاضل ${d.left} بس من "${name}". قلّلي الكمية.`, `Only ${d.left} left of “${name}”. Lower the quantity.`) : tr(`"${name}" خلصت بالمقاس ده. شيليها من السلة.`, `“${name}” is sold out in this size. Remove it from your bag.`);
    } catch { return tr('فيه قطعة خلصت من المخزون.', 'A piece in your bag has sold out.'); }
  }
  if (m === 'COUPON_MIN') return tr(`الكود ده للطلبات من ${money(Number(x.details))} وأكتر.`, `This code is for orders of ${money(Number(x.details))} or more.`);
  if (ERRORS[m]) return ERRORS[m];
  if (x.code && ERRORS[x.code]) return ERRORS[x.code];
  if (/fetch|network/i.test(m) || x.name === 'AuthRetryableFetchError') return tr('مفيش اتصال بالإنترنت. اتأكد من الشبكة وجرّب تاني.', 'No internet connection. Check your network and try again.');
  return tr('حصلت مشكلة ومقدرناش نكمّل. جرّب تاني.', 'Something went wrong and we couldn’t finish. Try again.');
}
