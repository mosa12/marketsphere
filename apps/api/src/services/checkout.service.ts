import { withTx, pool } from '../db';
import { reserve, releaseAllForOrder, consumeForOrder } from './inventory.service';
import { AppError } from '../middleware/errorHandler';
import { v4 as uuid } from 'uuid';

interface CheckoutItem { variantId: string; quantity: number }

/**
 * CAPSTONE: last-item race + idempotent duplicate checkout.
 * - Uses idempotency key on orders (unique) to make checkout retry-safe
 * - Locks inventory rows (SKIP LOCKED) so exactly one checkout wins
 */
export async function checkout(
  userId: string,
  items: CheckoutItem[],
  opts: { idempotencyKey: string; discountCode?: string }
) {
  // 1. Idempotency: if the key was already used, return existing order
  const existing = await pool.query(
    `SELECT id, status, total_cents FROM orders WHERE idempotency_key=$1 AND user_id=$2`,
    [opts.idempotencyKey, userId]
  );
  if (existing.rows.length > 0) {
    return { orderId: existing.rows[0].id, reused: true };
  }

  if (!items.length) throw new AppError(400, 'EMPTY_CART', 'No items');

  return await withTx(async (client) => {
    // 2. Create order shell
    const orderId = uuid();
    await client.query(
      `INSERT INTO orders (id, user_id, status, subtotal_cents, total_cents, idempotency_key)
       VALUES ($1,$2,'pending_payment',0,0,$3)`,
      [orderId, userId, opts.idempotencyKey]
    );

    // 3. Reserve each item; record line items; if any fails, rollback
    let subtotal = 0;
    for (const it of items) {
      const { rows: vRows } = await client.query(
        `SELECT pv.id, pv.price_cents, p.seller_id
           FROM product_variants pv JOIN products p ON p.id=pv.product_id
          WHERE pv.id=$1 AND p.active=true`,
        [it.variantId]
      );
      if (vRows.length === 0) throw new AppError(404, 'VARIANT_NOT_FOUND', 'Variant missing');
      const { price_cents, seller_id } = vRows[0];

      const { reservationId } = await reserve(client, it.variantId, it.quantity);

      // Link reservation to order
      await client.query(`UPDATE reservations SET order_id=$1 WHERE id=$2`, [orderId, reservationId]);

      // commission
      const { rows: sRows } = await client.query(
        `SELECT commission_rate FROM sellers WHERE id=$1`, [seller_id]
      );
      const rate = Number(sRows[0].commission_rate);
      const line = price_cents * it.quantity;
      const commission = Math.round(line * rate);

      await client.query(
        `INSERT INTO order_items (order_id, variant_id, seller_id, quantity, unit_price_cents, commission_cents)
         VALUES ($1,$2,$3,$4,$5,$6)`,
        [orderId, it.variantId, seller_id, it.quantity, price_cents, commission]
      );
      subtotal += line;
    }

    // 4. Discount
    let discount = 0;
    if (opts.discountCode) {
      const { rows: dRows } = await client.query(
        `SELECT * FROM discounts WHERE code=$1 AND active=true AND (usage_limit IS NULL OR used_count<usage_limit)
           AND (expires_at IS NULL OR expires_at > now())`,
        [opts.discountCode]
      );
      if (dRows.length === 0) throw new AppError(400, 'INVALID_DISCOUNT', 'Discount not valid');
      const d = dRows[0];
      discount = d.percent_off ? Math.round(subtotal * d.percent_off / 100) : d.amount_off_cents || 0;
      discount = Math.min(discount, subtotal);
      await client.query(`UPDATE discounts SET used_count=used_count+1 WHERE code=$1`, [d.code]);
    }

    // 5. Simple shipping: 500 cents flat unless subtotal >= 100 USD
    const shipping = subtotal - discount >= 10000 ? 0 : 500;
    const tax = 0;
    const total = subtotal - discount + shipping + tax;

    await client.query(
      `UPDATE orders SET subtotal_cents=$1, discount_cents=$2, shipping_cents=$3, tax_cents=$4,
        total_cents=$5, discount_code=$6 WHERE id=$7`,
      [subtotal, discount, shipping, tax, total, opts.discountCode || null, orderId]
    );

    return { orderId, reused: false, total };
  });
}

export async function markPaid(orderId: string, providerId: string, amount: number) {
  return withTx(async (client) => {
    const { rows } = await client.query(`SELECT status FROM orders WHERE id=$1 FOR UPDATE`, [orderId]);
    if (rows.length === 0) throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found');
    if (rows[0].status === 'paid') return { alreadyPaid: true };

    // insert payment (unique providerId guards dupes too)
    await client.query(
      `INSERT INTO payments (order_id, provider_id, amount_cents, status)
       VALUES ($1,$2,$3,'succeeded') ON CONFLICT (provider_id) DO NOTHING`,
      [orderId, providerId, amount]
    );
    await client.query(`UPDATE orders SET status='paid' WHERE id=$1`, [orderId]);
    await consumeForOrder(client, orderId);
    return { alreadyPaid: false };
  });
}