import { Router } from 'express';
import { z } from 'zod';
import { pool, withTx } from '../db';
import { requireAuth } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { AppError } from '../middleware/errorHandler';

export const cartRouter = Router();

async function ensureCart(userId: string) {
  const { rows } = await pool.query(
    `INSERT INTO carts (user_id) VALUES ($1)
     ON CONFLICT (user_id) DO UPDATE SET user_id=EXCLUDED.user_id
     RETURNING id`, [userId]);
  return rows[0].id as string;
}

cartRouter.get('/', requireAuth, async (req, res, next) => {
  try {
    const cartId = await ensureCart(req.user!.sub);
    const { rows } = await pool.query(
      `SELECT ci.variant_id, ci.quantity, v.name AS variant_name, v.price_cents, v.sku,
              p.title, p.slug, p.image_url, s.store_name
         FROM cart_items ci
         JOIN product_variants v ON v.id=ci.variant_id
         JOIN products p ON p.id=v.product_id
         JOIN sellers s ON s.id=p.seller_id
        WHERE ci.cart_id=$1`, [cartId]);
    res.json({ cartId, items: rows });
  } catch (e) { next(e); }
});

cartRouter.post('/items', requireAuth, validate({
  body: z.object({ variantId: z.string().uuid(), quantity: z.number().int().positive() })
}), async (req, res, next) => {
  try {
    const { variantId, quantity } = req.body;
    return withTx(async (client) => {
      const cartId = await ensureCart(req.user!.sub);
      await client.query(
        `INSERT INTO cart_items (cart_id, variant_id, quantity) VALUES ($1,$2,$3)
         ON CONFLICT (cart_id, variant_id) DO UPDATE SET quantity = cart_items.quantity + EXCLUDED.quantity`,
        [cartId, variantId, quantity]);
      res.json({ ok: true });
    });
  } catch (e) { next(e); }
});

cartRouter.delete('/items/:variantId', requireAuth, async (req, res, next) => {
  try {
    const cartId = await ensureCart(req.user!.sub);
    await pool.query(`DELETE FROM cart_items WHERE cart_id=$1 AND variant_id=$2`, [cartId, req.params.variantId]);
    res.json({ ok: true });
  } catch (e) { next(e); }
});