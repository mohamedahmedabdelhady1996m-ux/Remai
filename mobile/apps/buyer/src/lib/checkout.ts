import { tr } from '@remai/core';
import type { Product, Settings, Variant, Zone } from '@remai/core';
import type { BagLine } from './bag';

export type Row = BagLine & { product?: Product; variant?: Variant; problem?: string };

/** Joins the bag with what the store has right now. */
export function readBag(lines: BagLine[], products: Product[]): { rows: Row[]; subtotal: number; ok: boolean } {
  const rows = lines.map((l): Row => {
    const product = products.find((p) => p.id === l.productId);
    const variant = product?.product_variants.find((v) => v.id === l.variantId && v.active);
    const problem = !product || !variant || variant.stock < 1 ? tr('القطعة دي خلصت', 'This piece is sold out') : variant.stock < l.qty ? tr(`فاضل ${variant.stock} بس`, `Only ${variant.stock} left`) : undefined;
    return { ...l, product, variant, problem };
  });
  const cents = rows.reduce((n, r) => n + (r.problem ? 0 : Math.round(r.product!.price * 100) * r.qty), 0);
  return { rows, subtotal: cents / 100, ok: rows.length > 0 && rows.every((r) => !r.problem) };
}

/** What the customer is shown. The database works it out again and refuses the order if the two differ. */
export function totals(subtotal: number, discount: number, zone?: Zone, settings?: Settings) {
  const net = Math.round((subtotal - discount) * 100) / 100;
  const free = !!settings?.free_shipping_over && net >= settings.free_shipping_over;
  const shipping = zone ? (free ? 0 : zone.fee) : null;
  return { shipping, free, total: Math.round((net + (shipping ?? 0)) * 100) / 100 };
}
