/* The preview build (EXPO_PUBLIC_DEMO=1) runs on this pretend store instead of the database, so it can be
 * clicked through with sample products. Both preview apps share the browser's storage: an order placed in the
 * buyer app shows up in the owner app. Left out of real builds. */
import { DEMO_PHOTO } from './config';

type Row = Record<string, any>;
type DB = Record<string, Row[]>;
const KEY = 'remai-demo-12';
const H = 3_600_000;
const ago = (h: number) => new Date(Date.now() - h * H).toISOString();
const round = (n: number) => Math.round(n * 100) / 100;
const norm = (s: string) => s.toLowerCase().replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
const fail = (message: string, details = '') => Object.assign(new Error(message), { demo: { message, details, code: 'P0001', hint: null } });

const ZONES = ['القاهرة', 'الجيزة', 'القليوبية', 'الإسكندرية', 'البحيرة', 'مطروح', 'دمياط', 'الدقهلية', 'كفر الشيخ', 'الغربية', 'المنوفية', 'الشرقية', 'بورسعيد', 'الإسماعيلية', 'السويس', 'شمال سيناء', 'جنوب سيناء', 'بني سويف', 'الفيوم', 'المنيا', 'أسيوط', 'الوادي الجديد', 'سوهاج', 'قنا', 'الأقصر', 'أسوان', 'البحر الأحمر'];
const CATS: [string, string[]][] = [
  ['clothing', ['فساتين', 'بلوزات وتيشرتات', 'بناطيل وجينز', 'عبايات وإسدالات', 'طرح وإيشاربات']],
  ['accessories', ['خواتم', 'عقود', 'أساور', 'حلقان', 'نضارات']],
  ['shoes_bags', ['كعب', 'صنادل وفلات', 'شنط']],
  ['beauty', ['عطور', 'ميك أب']],
];
// name, category, price, price before, cost, photos, colours, sizes, stock per size, featured, description
type P = [string, string, number, number | null, number, string[], string[], string[], number[], boolean, string];
const PRODUCTS: P[] = [
  ['فستان ستان نبيتي', 'فساتين', 1450, 1800, 720, ['c-gown', 'c-gown-2'], ['نبيتي', 'كحلي', 'أسود'], ['S', 'M', 'L', 'XL'], [3, 6, 4, 2], true, 'ستان تقيل بيقع على الجسم بنعومة، وسط متكسّر وكم واسع بأسورة. بطانة كاملة وكم طويل.'],
  ['عباية كتان مطرّزة', 'عبايات وإسدالات', 1290, null, 610, ['c-abaya', 'c-abaya-2'], ['بيج', 'أسود'], ['52', '54', '56', '58'], [2, 5, 4, 1], true, 'كتان خفيف للنهار والسهرة، بتطريز دهبي على الكم. مفتوحة من قدام بكباسين مخفية.'],
  ['خاتم زيركون وردي', 'خواتم', 420, 560, 150, ['c-ring', 'c-ring-2'], ['دهبي', 'فضي'], ['6', '7', '8'], [4, 5, 3], true, 'حجر زيركون وردي بإطار فصوص، مطلي دهب.'],
  ['شنطة يد بقفل دهبي', 'شنط', 980, null, 460, ['c-bag-teal'], ['تركواز', 'أسود'], [], [3], false, 'شكل ثابت بيد قصيرة وحزام كتف بيتشال. جيب داخلي بسوستة.'],
  ['كعب ستيليتو بيج', 'كعب', 760, null, 350, ['c-heels', 'c-heels-2'], ['بيج'], ['37', '38', '39', '40'], [2, 4, 5, 2], true, 'كعب 8 سم بنعل داخلي مبطّن، لون بيمشي مع كل حاجة.'],
  ['سلسلة لؤلؤة', 'عقود', 340, null, 120, ['c-pearl', 'c-pearl-2'], ['دهبي'], [], [12], false, 'سلسلة رفيعة بلؤلؤة واحدة. طولها 42 سم وبتتوسع 5 سم.'],
  ['فستان شيفون تركواز', 'فساتين', 1180, 1390, 560, ['c-teal', 'c-teal-2'], ['تركواز'], ['S', 'M', 'L'], [2, 3, 2], true, 'شيفون طبقات بيتحرك معاكي، كم واسع ووسط بأستك.'],
  ['عباية سوداء مفتوحة', 'عبايات وإسدالات', 1090, null, 520, ['c-abaya-black', 'c-abaya-black-2'], ['أسود'], ['52', '54', '56'], [3, 4, 2], false, 'كريب أسود بقصّة مستقيمة، بتتلبس مفتوحة فوق أي طقم.'],
  ['عقد سلاسل طبقات', 'عقود', 390, 480, 140, ['c-layers', 'c-layers-2'], ['دهبي'], [], [9], false, 'تلات سلاسل في قطعة واحدة، بميدالية. مطلي دهب.'],
  ['شنطة جلد هافان', 'شنط', 1150, null, 590, ['c-bag', 'c-bag-2'], ['جملي'], [], [4], true, 'جلد محبّب بيد قصيرة وقفل دهبي. شكل ثابت، بجيب داخلي بسوستة.'],
  ['فستان قطيفة نبيتي', 'فساتين', 890, null, 410, ['c-velvet'], ['نبيتي', 'زيتي'], ['M', 'L', 'XL'], [4, 4, 2], false, 'قطيفة مضلّعة بجيوب، طوله تحت الركبة.'],
  ['طرحة شيفون وردي', 'طرح وإيشاربات', 145, null, 55, ['c-scarf'], ['وردي', 'أوف وايت', 'بيج'], [], [20], false, 'شيفون ناعم مابيزحلقش، مقاس 75 في 190 سم.'],
  ['غوايش دهبي', 'أساور', 280, null, 95, ['c-bangles', 'c-bangles-2'], ['دهبي'], [], [7], false, 'طقم غوايش بيتلبس سوا أو كل واحدة لوحدها.'],
  ['حلق قمر', 'حلقان', 190, 240, 60, ['c-crescent', 'c-crescent-2'], ['دهبي', 'فضي'], [], [11], false, 'هلال مطلي دهب بفص زيركون، خفيف على الودن طول اليوم.'],
  ['قميص أبيض كلاسيك', 'بلوزات وتيشرتات', 520, null, 230, ['c-shirt'], ['أبيض'], ['S', 'M', 'L'], [5, 6, 3], false, 'قطن بقصّة مريحة، بيتلبس جوه أو بره البنطلون.'],
  ['روج مات روز', 'ميك أب', 210, null, 85, ['c-lipstick'], ['روز'], [], [14], false, 'لون روز طبيعي بثبات طويل.'],
  ['طقم روج وبودرة', 'ميك أب', 650, 790, 310, ['c-makeup'], [], [], [5], false, 'تلات درجات روج وبودرة مضغوطة بمراية في طقم واحد.'],
  ['نضارة شمس دايرة', 'نضارات', 330, null, 120, ['c-sunglasses'], ['دهبي'], [], [8], false, 'إطار معدن رفيع وعدسة خضرا.'],
  ['خاتم سوليتير', 'خواتم', 470, null, 180, ['c-solitaire'], ['فضي'], ['6', '7', '8'], [2, 0, 3], false, 'فص زيركون كبير بإطار فصوص، وفصوص على الدبلة.'],
  ['أسورة سلسلة', 'أساور', 260, null, 90, ['c-chain', 'c-chain-2'], ['دهبي'], [], [2], false, 'سلسلة حلقات بقفل محكم.'],
  ['بونشو كروشيه', 'بلوزات وتيشرتات', 480, null, 210, ['c-poncho', 'c-poncho-2'], ['أوف وايت'], [], [6], false, 'شغل كروشيه بشراشيب، مقاس واحد.'],
  ['كعب مشجّر', 'كعب', 820, 950, 390, ['c-floral'], ['أزرق'], ['37', '38', '39'], [1, 3, 2], false, 'قماش مشجّر بكعب 10 سم.'],
];
const PEOPLE: [string, number][] = [['سارة محمود', 1], ['نورهان علي', 2], ['آية حسن', 2], ['منة إبراهيم', 2], ['هدير سمير', 1], ['ياسمين خالد', 1], ['دينا مصطفى', 2], ['رنا أشرف', 1], ['مي طارق', 2], ['إسراء جمال', 2], ['فاطمة سعيد', 2], ['شيماء عادل', 1], ['ندى وليد', 1], ['مريم أحمد', 2]];
const STEPS = ['new', 'confirmed', 'shipped', 'delivered'];
// hours ago, step, [product, quantity][], cash already handed over
const ORDERS: [number, string, [number, number][], boolean][] = [
  [140, 'delivered', [[16, 1]], true], [123, 'delivered', [[6, 1], [5, 1]], true], [101, 'delivered', [[4, 1], [13, 1]], true], [96, 'delivered', [[1, 2]], true], [77, 'delivered', [[3, 1]], true],
  [70, 'delivered', [[10, 1]], false], [52, 'delivered', [[0, 1], [8, 1]], false], [46, 'shipped', [[0, 1]], false], [31, 'shipped', [[7, 1], [11, 2]], false], [27, 'confirmed', [[9, 1]], false], [20, 'confirmed', [[6, 1]], false],
  [5, 'new', [[3, 1], [4, 1]], false], [2, 'new', [[2, 1]], false], [1, 'new', [[1, 1], [5, 1]], false],
];

function seed(): DB {
  const cats = CATS.flatMap(([department, names]) => names.map((name, i) => ({ department, name, sort: i, active: true }))).map((c, i) => ({ id: i + 1, ...c }));
  const products: Row[] = [], variants: Row[] = [], costs: Row[] = [];
  PRODUCTS.forEach(([name, category, price, before, cost, photos, colors, sizes, stock, featured, description], i) => {
    const id = `00000000-0000-4000-8000-${String(i + 1).padStart(12, '0')}`;
    products.push({ id, category_id: cats.find((c) => c.name === category)!.id, name, description, price, compare_at_price: before, images: photos.map((x) => `${x}.webp`), featured, active: true, sample: true, created_at: ago(i === 1 ? 0.5 : i * 5 + 1), search: norm(`${name} ${description}`) });
    costs.push({ product_id: id, cost });
    let sort = 0;
    for (const color of colors.length ? colors : ['']) (sizes.length ? sizes : ['']).forEach((size, k) => { variants.push({ id: `00000000-0000-4000-9000-${String((i + 1) * 100 + sort).padStart(12, '0')}`, product_id: id, size, color, stock: stock[k], sort, active: true }); sort++; });
  });
  const orders: Row[] = [], items: Row[] = [];
  ORDERS.forEach(([h, status, wanted, cash], i) => {
    const [name, zone] = PEOPLE[i], id = 2001 + i, step = STEPS.indexOf(status);
    const subtotal = wanted.reduce((n, [k, qty]) => n + products[k].price * qty, 0), fee = subtotal >= 2000 ? 0 : zone === 1 ? 100 : 70, pay = ['cash', 'instapay', 'cash', 'vodafone'][i % 4];
    orders.push({ id, user_id: `demo-${i}`, request_id: String(id), status, customer_name: name, phone: `0100000${1000 + i}`, zone_id: zone, zone_name: ZONES[zone - 1], address: 'شارع التحرير، عمارة 12، الدور الرابع', note: i === 13 ? 'ياريت بعد الساعة 5' : '', subtotal, discount: 0, shipping_fee: fee, total: subtotal + fee, coupon_code: null, created_at: ago(h), confirmed_at: step > 0 ? ago(h * 0.9) : null, shipped_at: step > 1 ? ago(h * 0.7) : null, delivered_at: step > 2 ? ago(h * 0.4) : null, closed_at: null, pay_method: pay, cash_received_at: cash ? ago(h * 0.3) : pay !== 'cash' && step > 0 ? ago(h * 0.95) : null });
    wanted.forEach(([k, qty]) => { const p = products[k], v = variants.find((x) => x.product_id === p.id)!; items.push({ id: items.length + 1, order_id: id, product_id: p.id, variant_id: v.id, name: p.name, size: v.size, color: v.color, image: p.images[0], unit_price: p.price, qty, unit_cost: costs[k].cost }); });
  });
  return {
    store_settings: [{ id: true, is_open: true, announcement: '', whatsapp: '01000000000', return_days: 14, free_shipping_over: 2000, low_stock_at: 2, shipping_reviewed: true, instapay: '01000000000', instapay_name: 'Remai Store', vodafone_cash: '01000000000' }],
    shipping_zones: ZONES.map((name, i) => ({ id: i + 1, name, fee: i === 0 ? 100 : i === 1 ? 70 : 0, active: i < 2 })),
    product_categories: cats, store_products: products, product_variants: variants, product_costs: costs, shop_orders: orders, shop_order_items: items,
    coupons: [{ code: 'REMAI10', kind: 'percent', value: 10, min_subtotal: 500, ends_at: null, max_uses: null, used: 7, active: true, created_at: ago(300) }],
    shop_returns: [{ id: 1, order_id: 2006, item_id: items.find((x) => x.order_id === 2006)!.id, user_id: 'demo-5', qty: 1, reason: 'المقاس مش مناسب', status: 'pending', refund_amount: 890, restocked: false, created_at: ago(9), resolved_at: null }],
    cash_entries: [{ id: 1, kind: 'expense', category: 'تغليف', amount: 180, note: 'علب وشرايط', at: ago(60), created_by: 'demo-owner' }, { id: 2, kind: 'expense', category: 'إعلانات', amount: 400, note: '', at: ago(30), created_by: 'demo-owner' }],
    account_closings: [{ id: 1, period_start: ago(24 * 37), period_end: ago(24 * 7), opening_cash: 1500, expected_cash: 2500, counted_cash: 2500, difference: 0, note: '', created_at: ago(24 * 7),
      report: { orders: 21, pieces: 33, uncosted_pieces: 0, sales: 18640, discounts: 520, shipping: 1185, refunds: 760, cost: 8420, expenses: 2350, profit: 7775, cash_sales: 18200, withdrawals: 14090, deposits: 0, cash_change: 1000 } }],
    customer_profiles: [], staff: [{ user_id: 'demo-owner', role: 'owner', name: '', created_at: ago(900) }],
  };
}
const save = (d: DB) => localStorage.setItem(KEY, JSON.stringify(d));
function load(): DB {
  const saved = localStorage.getItem(KEY);
  if (saved) return JSON.parse(saved);
  const d = seed(); save(d); return d;
}

const sum = (rows: Row[], f: (x: Row) => number) => round(rows.reduce((n, x) => n + f(x), 0));
function books(d: DB, from: string, to: string): Row {
  const within = (x: string | null) => !!x && x > from && x <= to;
  const orders = d.shop_orders.filter((o) => within(o.delivered_at)), items = d.shop_order_items.filter((i) => orders.some((o) => o.id === i.order_id));
  const back = d.shop_returns.filter((r) => r.status === 'approved' && within(r.resolved_at));
  const cash = (kind: string) => sum(d.cash_entries.filter((x) => x.kind === kind && within(x.at)), (x) => x.amount);
  const b: Row = {
    orders: orders.length, pieces: sum(items, (i) => i.qty), uncosted_pieces: 0, sales: sum(orders, (o) => o.subtotal), discounts: sum(orders, (o) => o.discount), shipping: sum(orders, (o) => o.shipping_fee), refunds: sum(back, (r) => r.refund_amount),
    cost: sum(items, (i) => i.qty * i.unit_cost) - sum(back.filter((r) => r.restocked), (r) => r.qty * d.shop_order_items.find((i) => i.id === r.item_id)!.unit_cost),
    expenses: cash('expense'), withdrawals: cash('withdrawal'), deposits: cash('deposit'), cash_sales: sum(d.shop_orders.filter((o) => within(o.cash_received_at)), (o) => o.total),
  };
  b.profit = round(b.sales - b.discounts + b.shipping - b.refunds - b.cost - b.expenses);
  b.cash_change = round(b.cash_sales + b.deposits - b.expenses - b.withdrawals - b.refunds);
  return b;
}
function openPeriod(d: DB): Row {
  const last = [...d.account_closings].sort((a, b) => (a.period_end < b.period_end ? 1 : -1))[0], b = books(d, last?.period_end ?? '', '9999');
  return { ...b, since: last?.period_end ?? null, opening_cash: last?.counted_cash ?? 0, expected_cash: round((last?.counted_cash ?? 0) + b.cash_change), with_courier: sum(d.shop_orders.filter((o) => o.status === 'delivered' && !o.cash_received_at), (o) => o.total) };
}
function discountOf(d: DB, code: string, subtotal: number) {
  const c = d.coupons.find((x) => x.code === code.trim().toUpperCase() && x.active);
  if (!c) throw fail('COUPON_INVALID');
  if (subtotal < c.min_subtotal) throw fail('COUPON_MIN', String(c.min_subtotal));
  return Math.min(subtotal, c.kind === 'percent' ? round((subtotal * c.value) / 100) : c.value);
}
const stockBack = (d: DB, variantId: string, qty: number) => { const v = d.product_variants.find((x) => x.id === variantId); if (v) v.stock += qty; };
const nextId = (rows: Row[]) => Math.max(0, ...rows.map((r) => Number(r.id) || 0)) + 1;
const order = (d: DB, id: number) => d.shop_orders.find((o) => o.id === id)!;

function removeProducts(d: DB, ids: string[]) {
  d.store_products = d.store_products.filter((p) => !ids.includes(p.id));
  for (const t of ['product_variants', 'product_costs']) d[t] = d[t].filter((x) => !ids.includes(x.product_id));
  return [];
}

const RPC: Record<string, (d: DB, a: Row, uid: string) => unknown> = {
  check_coupon: (d, a) => discountOf(d, a.p_code, a.p_subtotal),
  place_order: (d, a, uid) => {
    const same = d.shop_orders.find((o) => o.user_id === uid && o.request_id === a.p_request_id);
    if (same) return same.id;
    const zone = d.shipping_zones.find((x) => x.id === a.p_zone_id && x.active);
    if (!zone) throw fail('BAD_ZONE');
    const id = nextId(d.shop_orders);
    let subtotal = 0;
    for (const l of a.p_items) {
      const v = d.product_variants.find((x) => x.id === l.variant_id), p = d.store_products.find((x) => x.id === v?.product_id);
      if (!v || !p) throw fail('ITEM_GONE');
      if (v.stock < l.qty) throw fail('OUT_OF_STOCK', JSON.stringify({ name: p.name, left: v.stock }));
      v.stock -= l.qty; subtotal += p.price * l.qty;
      d.shop_order_items.push({ id: nextId(d.shop_order_items), order_id: id, product_id: p.id, variant_id: v.id, name: p.name, size: v.size, color: v.color, image: p.images[0] ?? '', unit_price: p.price, qty: l.qty, unit_cost: d.product_costs.find((x) => x.product_id === p.id)?.cost ?? 0 });
    }
    const discount = a.p_coupon ? discountOf(d, a.p_coupon, subtotal) : 0, over = d.store_settings[0].free_shipping_over, fee = over && subtotal - discount >= over ? 0 : zone.fee;
    d.shop_orders.push({ id, user_id: uid, request_id: a.p_request_id, status: 'new', customer_name: a.p_name.trim(), phone: a.p_phone, zone_id: zone.id, zone_name: zone.name, address: a.p_address, note: a.p_note ?? '', subtotal, discount, shipping_fee: fee, total: round(subtotal - discount + fee), coupon_code: a.p_coupon || null, created_at: ago(0), confirmed_at: null, shipped_at: null, delivered_at: null, closed_at: null, pay_method: a.p_pay ?? 'cash', cash_received_at: null });
    d.customer_profiles = [...d.customer_profiles.filter((x) => x.user_id !== uid), { user_id: uid, name: a.p_name, phone: a.p_phone, zone_id: zone.id, address: a.p_address }];
    return id;
  },
  place_order_paying: (d, a, uid) => RPC.place_order(d, a, uid),
  cancel_my_order: (d, a) => {
    if (order(d, a.p_order).status !== 'new') throw fail('TOO_LATE');
    if (order(d, a.p_order).cash_received_at) throw fail('PAID_ORDER');
    RPC.set_order_status(d, { ...a, p_status: 'cancelled' }, '');
  },
  request_return: (d, a, uid) => {
    const i = d.shop_order_items.find((x) => x.id === a.p_item)!, id = nextId(d.shop_returns);
    d.shop_returns.push({ id, order_id: i.order_id, item_id: i.id, user_id: uid, qty: a.p_qty, reason: a.p_reason, status: 'pending', refund_amount: i.unit_price * a.p_qty, restocked: false, created_at: ago(0), resolved_at: null });
    return id;
  },
  delete_my_account: () => undefined,
  set_order_status: (d, a) => {
    const o = order(d, a.p_order), at = STEPS.indexOf(a.p_status), ended = at < 0;
    if (ended) d.shop_order_items.filter((i) => i.order_id === o.id).forEach((i) => stockBack(d, i.variant_id, i.qty));
    if (ended && o.cash_received_at) d.cash_entries.push({ id: nextId(d.cash_entries), kind: 'withdrawal', category: 'رد فلوس طلب', amount: o.total, note: `طلب ${o.id}`, at: ago(0), created_by: 'demo-owner' });
    Object.assign(o, { status: a.p_status }, ended ? { closed_at: ago(0) } : { confirmed_at: at > 0 ? o.confirmed_at ?? ago(0) : null, shipped_at: at > 1 ? o.shipped_at ?? ago(0) : null, delivered_at: at > 2 ? o.delivered_at ?? ago(0) : null });
  },
  receive_cash: (d, a) => {
    const paid = d.shop_orders.filter((o) => a.p_orders.includes(o.id) && !o.cash_received_at && (o.status === 'delivered' || (o.pay_method !== 'cash' && STEPS.includes(o.status))));
    paid.forEach((o) => { o.cash_received_at = ago(0); });
    return sum(paid, (o) => o.total);
  },
  resolve_return: (d, a) => {
    const r = d.shop_returns.find((x) => x.id === a.p_return)!;
    Object.assign(r, { status: a.p_approve ? 'approved' : 'rejected', restocked: !!(a.p_approve && a.p_restock), resolved_at: ago(0) });
    if (r.restocked) stockBack(d, d.shop_order_items.find((i) => i.id === r.item_id)!.variant_id, r.qty);
  },
  save_product: (d, a) => {
    const id = a.p_product.id || crypto.randomUUID(), old = d.store_products.find((x) => x.id === id);
    const row = { active: true, featured: false, images: [], compare_at_price: null, ...a.p_product, id, sample: false, created_at: old?.created_at ?? ago(0), search: norm(`${a.p_product.name} ${a.p_product.description ?? ''}`) };
    if (old) Object.assign(old, row); else d.store_products.push(row);
    const kept = a.p_variants.map((v: Row, sort: number) => {
      const size = v.size ?? '', color = v.color ?? '', was = d.product_variants.find((x) => x.product_id === id && x.size === size && x.color === color);
      if (was) { Object.assign(was, { active: true, sort, stock: Math.max(0, was.stock + v.stock - (v.stock_was ?? 0)) }); return was.id; }
      const n = crypto.randomUUID(); d.product_variants.push({ id: n, product_id: id, size, color, stock: v.stock, sort, active: true }); return n;
    });
    d.product_variants.forEach((v) => { if (v.product_id === id && !kept.includes(v.id)) Object.assign(v, { active: false, stock: 0 }); });
    d.product_costs = d.product_costs.filter((x) => x.product_id !== id);
    if (a.p_cost !== null) d.product_costs.push({ product_id: id, cost: a.p_cost });
    return id;
  },
  delete_product: (d, a) => removeProducts(d, [a.p_product]),
  delete_sample_products: (d) => removeProducts(d, d.store_products.filter((p) => p.sample).map((p) => p.id)),
  list_staff: () => [{ user_id: 'demo-owner', email: 'owner@remai.example', role: 'owner' }],
  set_staff: () => { throw fail('NO_SUCH_USER'); },
  create_staff_code: () => 'ABCDE-23456',
  redeem_staff_code: () => undefined,
  create_my_login: () => undefined,
  finance_report: (d, a) => books(d, new Date(a.p_from).toISOString(), new Date(a.p_to).toISOString()),
  open_period: (d) => openPeriod(d),
  close_accounts: (d, a) => {
    const o = openPeriod(d), id = nextId(d.account_closings);
    d.account_closings.push({ id, period_start: o.since ?? ago(24 * 7), period_end: ago(0), report: o, opening_cash: o.opening_cash, expected_cash: o.expected_cash, counted_cash: a.p_counted, difference: round(a.p_counted - o.expected_cash), note: a.p_note ?? '', created_at: ago(0) });
    return id;
  },
  dashboard: (d) => {
    const day = (t: number | string) => { const x = new Date(t); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
    const live = d.shop_orders.filter((o) => STEPS.includes(o.status)), top: Record<string, number> = {};
    d.shop_order_items.forEach((i) => { if (live.some((o) => o.id === i.order_id)) top[i.name] = (top[i.name] ?? 0) + i.qty; });
    return {
      by_status: Object.fromEntries(['new', 'confirmed', 'shipped'].map((s) => [s, d.shop_orders.filter((o) => o.status === s).length]).filter((x) => x[1])),
      pending_returns: d.shop_returns.filter((r) => r.status === 'pending').length,
      low_stock: d.product_variants.filter((v) => v.active && v.stock <= d.store_settings[0].low_stock_at).sort((a, b) => a.stock - b.stock).slice(0, 5).map((v) => ({ id: v.product_id, name: d.store_products.find((x) => x.id === v.product_id)!.name, size: v.size, color: v.color, stock: v.stock })),
      week: Array.from({ length: 7 }, (_, i) => { const k = day(Date.now() - (6 - i) * 24 * H), l = live.filter((o) => day(o.created_at) === k); return { day: k, total: sum(l, (o) => o.total), orders: l.length }; }),
      top: Object.entries(top).map(([name, qty]) => ({ name, qty })).sort((a, b) => b.qty - a.qty).slice(0, 5),
    };
  },
};

/** The few filters the apps use, in PostgREST's own notation. */
function matches(row: Row, col: string, cond: string): boolean {
  if (cond.startsWith('not.')) return !matches(row, col, cond.slice(4));
  const dot = cond.indexOf('.'), op = cond.slice(0, dot), v = cond.slice(dot + 1), x = row[col];
  if (op === 'eq') return String(x) === v;
  if (op === 'is') return String(x ?? null) === v;
  if (op === 'gt') return x > v;
  if (op === 'lte') return Number(x) <= Number(v);
  if (op === 'gte') return Number(x) >= Number(v);
  if (op === 'in') return v.slice(1, -1).split(',').map((s) => s.replace(/^"|"$/g, '')).includes(String(x));
  if (op === 'like' || op === 'ilike') return norm(String(x)).includes(norm(v.replace(/%/g, '')));
  return true;
}
const json = (body: unknown, status = 200) => new Response(body === undefined ? null : JSON.stringify(body), { status: body === undefined ? 204 : status, headers: { 'content-type': 'application/json' } });

function auth(path: string, body: Row) {
  if (path.endsWith('/logout')) return json(undefined);
  const owner = !!body.email, id = owner ? 'demo-owner' : `guest-${crypto.randomUUID()}`, life = 3600 * 24 * 30, exp = Math.floor(Date.now() / 1000) + life;
  const part = (o: unknown) => btoa(JSON.stringify(o)).replace(/=/g, '');
  return json({ access_token: `${part({ alg: 'HS256', typ: 'JWT' })}.${part({ sub: id, exp })}.demo`, token_type: 'bearer', expires_in: life, expires_at: exp, refresh_token: 'demo', user: { id, aud: 'authenticated', email: body.email, is_anonymous: !owner, app_metadata: {}, user_metadata: {}, created_at: ago(0) } });
}

/** Photos added in the preview stay in this browser. When it has no more room, the owner is told. */
async function photos(method: string, name: string, body: unknown) {
  if (method === 'DELETE') { for (const p of (JSON.parse(String(body)) as { prefixes: string[] }).prefixes) localStorage.removeItem(DEMO_PHOTO + p); return json([]); }
  try {
    const bytes = new Uint8Array(await new Response(body as BodyInit).arrayBuffer()); let s = '';
    for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192));
    localStorage.setItem(DEMO_PHOTO + name, `data:image/jpeg;base64,${btoa(s)}`);
    return json({ Key: name, Id: name });
  } catch { return json({ message: 'DEMO_PHOTO', statusCode: '400', error: 'DEMO_PHOTO' }, 400); }
}

export const demoFetch: typeof fetch = async (input, init) => {
  const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url), method = init?.method ?? 'GET', headers = new Headers(init?.headers);
  const body = typeof init?.body === 'string' && init.body ? JSON.parse(init.body) : {};
  await new Promise((r) => setTimeout(r, 140));
  if (url.pathname.startsWith('/auth/v1')) return auth(url.pathname, body);
  if (url.pathname.startsWith('/storage')) return photos(method, url.pathname.split('/').pop()!, init?.body);
  let uid = '';
  try { uid = JSON.parse(atob(headers.get('authorization')?.split('.')[1] ?? '')).sub ?? ''; } catch { /* nobody signed in yet */ }
  const d = load(), name = url.pathname.split('/').pop()!;
  if (url.pathname.includes('/rpc/')) {
    try { const r = RPC[name](d, body, uid); save(d); return json(r ?? undefined); } catch (e) { return json((e as { demo?: unknown }).demo ?? { message: String(e) }, 400); }
  }
  const table = (d[name] ??= []);
  let rows = table;
  for (const [k, v] of url.searchParams) if (!['select', 'order', 'limit', 'offset', 'on_conflict', 'columns', 'or', 'hue'].includes(k) && !k.includes('.')) rows = rows.filter((r) => matches(r, k, v));
  const hues = url.searchParams.get('hue.color');
  if (hues) rows = rows.filter((p) => d.product_variants.some((v) => v.product_id === p.id && v.active && matches(v, 'color', hues)));
  for (const any of url.searchParams.getAll('or')) rows = rows.filter((r) => any.slice(1, -1).split(',').some((x) => { const [k, ...v] = x.split('.'); return matches(r, k, v.join('.')); }));
  if (method === 'PATCH') { rows.forEach((r) => Object.assign(r, body)); save(d); return json([]); }
  if (method === 'DELETE') { d[name] = table.filter((r) => !rows.includes(r)); save(d); return json([]); }
  if (method === 'POST') {
    for (const x of Array.isArray(body) ? body : [body]) {
      const was = x.id !== undefined ? table.find((r) => r.id === x.id) : undefined;
      if (was) Object.assign(was, x);
      else table.push({ ...(x.code ? { used: 0 } : { id: nextId(table), sort: 99 }), active: true, created_at: ago(0), at: ago(0), ...x });
    }
    save(d); return json([], 201);
  }
  for (const part of (url.searchParams.get('order') ?? '').split(',').filter(Boolean).reverse()) {
    const [col, dir] = part.split('.');
    rows = [...rows].sort((a, b) => (a[col] === b[col] ? 0 : (a[col] > b[col] ? 1 : -1) * (dir === 'desc' ? -1 : 1)));
  }
  const from = Number(url.searchParams.get('offset') ?? 0);
  rows = rows.slice(from, from + Number(url.searchParams.get('limit') ?? 1000));
  if (name === 'product_categories' && url.searchParams.get('select')?.includes('store_products')) {
    rows = rows.map((c) => ({ ...c, store_products: d.store_products.filter((p) => p.active && p.category_id === c.id).sort((a, b) => (a.created_at < b.created_at ? 1 : -1)).slice(0, 1) })).filter((c) => c.store_products.length);
  }
  if (name === 'store_products') rows = rows.map((p) => ({ ...p, product_variants: d.product_variants.filter((v) => v.product_id === p.id) }));
  if (name === 'shop_orders') rows = rows.map((o) => ({ ...o, shop_order_items: d.shop_order_items.filter((i) => i.order_id === o.id), shop_returns: d.shop_returns.filter((r) => r.order_id === o.id) }));
  if (name === 'shop_returns') rows = rows.map((r) => ({ ...r, shop_order_items: d.shop_order_items.find((i) => i.id === r.item_id), shop_orders: order(d, r.order_id) }));
  if (headers.get('accept')?.includes('pgrst.object')) return rows.length ? json(rows[0]) : json({ code: 'PGRST116', message: 'not found', details: 'The result contains 0 rows' }, 406);
  return json(rows);
};
