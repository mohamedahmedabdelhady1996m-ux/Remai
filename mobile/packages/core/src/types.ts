import { tr } from './lang';

export type Department = 'clothing' | 'accessories' | 'shoes_bags' | 'beauty';
export const DEPARTMENTS: { key: Department; name: string }[] = [
  { key: 'clothing', name: tr('ملابس', 'Clothing') },
  { key: 'accessories', name: tr('إكسسوارات', 'Accessories') },
  { key: 'shoes_bags', name: tr('أحذية وشنط', 'Shoes and bags') },
  { key: 'beauty', name: tr('جمال وعطور', 'Beauty') },
];

export type Category = { id: number; department: Department; name: string; sort: number; active: boolean };
export type Variant = { id: string; size: string; color: string; stock: number; sort: number; active: boolean };
export type Product = {
  id: string; category_id: number; name: string; description: string; price: number;
  compare_at_price: number | null; images: string[]; featured: boolean; active: boolean; created_at: string;
  product_variants: Variant[];
};
export type Zone = { id: number; name: string; fee: number; active: boolean };
export type Settings = {
  is_open: boolean; announcement: string; whatsapp: string; return_days: number;
  free_shipping_over: number | null; low_stock_at: number; shipping_reviewed: boolean;
  instapay: string; instapay_name: string; vodafone_cash: string;
};
export type PayMethod = 'cash' | 'instapay' | 'vodafone';
export const PAY_NAME: Record<PayMethod, string> = { cash: tr('كاش عند الاستلام', 'Cash on delivery'), instapay: tr('إنستا باي', 'InstaPay'), vodafone: tr('فودافون كاش', 'Vodafone Cash') };
/** The ways to pay the store has set up. */
export const payWays = (s: Settings): PayMethod[] => ['cash', ...(s.instapay ? ['instapay' as const] : []), ...(s.vodafone_cash ? ['vodafone' as const] : [])];
export type OrderStatus = 'new' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled' | 'returned';
export type OrderItem = {
  id: number; product_id: string | null; variant_id: string | null; name: string; size: string; color: string;
  image: string; unit_price: number; qty: number;
};
export type ReturnRow = {
  id: number; order_id: number; item_id: number; qty: number; reason: string;
  status: 'pending' | 'approved' | 'rejected'; refund_amount: number; restocked: boolean; created_at: string;
};
export type Order = {
  id: number; status: OrderStatus; customer_name: string; phone: string; zone_id: number; zone_name: string;
  address: string; note: string; subtotal: number; discount: number; shipping_fee: number; total: number;
  coupon_code: string | null; created_at: string; confirmed_at: string | null; shipped_at: string | null;
  delivered_at: string | null; closed_at: string | null;
  /** How the customer chose to pay, and when the money reached the owner: from the courier, or by transfer. */
  pay_method: PayMethod; cash_received_at: string | null;
  shop_order_items: OrderItem[]; shop_returns: ReturnRow[];
};

export const PRODUCT_FIELDS =
  'id,category_id,name,description,price,compare_at_price,images,featured,active,created_at,product_variants(id,size,color,stock,sort,active)';
export const ORDER_FIELDS = '*,shop_order_items(*),shop_returns(*)';

export const STATUS_NAME: Record<OrderStatus, string> = {
  new: tr('جديد', 'New'), confirmed: tr('بيتجهّز', 'Being prepared'), shipped: tr('مع المندوب', 'With the courier'), delivered: tr('اتسلّم', 'Delivered'), cancelled: tr('ملغي', 'Cancelled'), returned: tr('مرتجع من الباب', 'Sent back at the door'),
};
export const RETURN_NAME = { pending: tr('مستني مراجعة', 'under review'), approved: tr('مقبول', 'accepted'), rejected: tr('مرفوض', 'declined') };
