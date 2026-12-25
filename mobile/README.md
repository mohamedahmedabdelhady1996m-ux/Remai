# تطبيقات ريماي

تطبيقين على قاعدة بيانات واحدة:

| المجلد | إيه هو |
|---|---|
| `apps/buyer` | **ريماي**: تطبيق العميلة (تصفح، سلة، طلب بالدفع عند الاستلام، متابعة، مرتجعات) |
| `apps/owner` | **ريماي إدارة**: الطلبات، المنتجات والمخزون، المرتجعات، الخزنة والأرباح وقفل الحساب، الكوبونات، الشحن، الفريق |
| `packages/core` | الشكل والاتصال بالقاعدة المشترك بينهم |
| `supabase` | جداول القاعدة وصلاحياتها واختباراتها |

## التشغيل
```bash
npm install
npm run buyer     # أو npm run owner
```
للتجربة على قاعدة تانية: `EXPO_PUBLIC_SUPABASE_URL` و `EXPO_PUBLIC_SUPABASE_KEY`.

## الأندرويد
كل push بيبني ملفين APK على GitHub Actions ويحطهم في release اسمه `apk-test`.
قبل النشر الحقيقي ضيف مفتاح توقيع خاص في Secrets: `ANDROID_KEYSTORE_BASE64` و `ANDROID_KEYSTORE_PASSWORD` و `ANDROID_KEY_ALIAS`.
من غيره النسخة بتتوقّع بمفتاح تجربة معروف، ومناسبة للتجربة بس. تغيير المفتاح بعد التركيب بيحتاج مسح النسخة القديمة.

## الآيفون والويب
```bash
cd apps/buyer && npx expo export -p web    # الناتج في dist
```
ارفع `dist` على Cloudflare Pages (مجاني). العميلة بتفتح اللينك من Safari وتختار "إضافة إلى الشاشة الرئيسية".

## قاعدة البيانات
`supabase/migrations` بالترتيب. الاختبارات على Postgres محلي:
```bash
PGHOST=localhost PGUSER=postgres PGPASSWORD=... npm run test:db
```
قواعد مهمة:
- السعر والخصم والشحن والمخزون بيتحسبوا في القاعدة (`place_order`)، ومش بيتاخدوا من الموبايل.
- التكلفة والأرباح والحسابات للـ owner بس، حتى الموظف مش بيشوفها.
- الدفع: كاش للمندوب، أو تحويل (إنستا باي / فودافون كاش) بالأرقام اللي في إعدادات المتجر. `cash_received_at` هو وقت وصول الفلوس في الحالتين، والبيع نفسه بيتحسب وقت التسليم.
- مفيش خدمة إيميل في المشروع: دخول الفريق بكود مرة واحدة من صفحة فريق العمل (`create_staff_code` ثم `redeem_staff_code`)، وكل واحد بيختار كلمة السر بنفسه. أول كود بيتعمل من SQL: `select private.new_staff_code('email', 'owner', null)`.
- بعد `close_accounts` مفيش حاجة في الفترة المقفولة بتتغيّر.
- الخطة المجانية مفيهاش نسخ احتياطي تلقائي.

## Clickable preview

`mobile/demo/build.sh` builds both apps with sample products and no database (`EXPO_PUBLIC_DEMO=1`) into `mobile/demo/dist`: the buyer app at `/shop/`, the owner app at `/owner/`. The pretend store is `packages/core/src/demo.ts`; it is left out of real builds. Photos in `demo/photos` are from Unsplash or AI-made and are for the preview only.

## Hosting: Cloudflare Pages

Three Pages projects connected to this repository: every push to `mobile-apps` builds and publishes them. Root directory `mobile`, output a plain folder of files. `public/_headers` and `public/_redirects` in each app set the headers and send every address to the app. Try one locally with `npx wrangler pages dev <folder>`.

| Project | Build (from `mobile/`) | Folder |
| --- | --- | --- |
| Buyer | `cd apps/buyer && npx expo export -p web` | `apps/buyer/dist` |
| Owner | `cd apps/owner && npx expo export -p web` | `apps/owner/dist` |
| Preview | `demo/build.sh` | `demo/dist` |

| Project | Address |
| --- | --- |
| Buyer | https://remai-store.pages.dev |
| Owner | https://remai-owner.pages.dev |
| Preview | https://remai-demo.pages.dev |

## Sample products

`supabase/samples.sql` fills an empty store with sample products (`store_products.sample`), run once by hand. The owner clears them from the products page; editing one makes it a real product. Their photos come from the preview site (`SAMPLE_PHOTOS` in `packages/core/src/config.ts`).
