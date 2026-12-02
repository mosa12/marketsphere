import { Router } from 'express';
import { z } from 'zod';
import { pool } from '../db';
import { requireAuth } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { checkout } from '../services/checkout.service';
import { AppError } from '../middleware/errorHandler';

export const checkoutRouter = Router();

checkoutRouter.post('/', requireAuth, validate({
  body: z.object({
    discountCode: z.string().optional(),
    idempotencyKey: z.string().min(8)
  })
}), async (req, res, next) => {
  try {
    const cartId = (await pool.query(`SELECT id FROM carts WHERE user_id=$1`, [req.user!.sub])).rows[0]?.id;
    if (!cartId) throw new AppError(400, 'EMPTY_CART', 'No cart');
    const items = (await pool.query(
      `SELECT variant_id AS "variantId", quantity FROM cart_items WHERE cart_id=$1`, [cartId])).rows;
    if (!items.length) throw new AppError(400, 'EMPTY_CART', 'Cart is empty');

    const result = await checkout(req.user!.sub, items, {
      idempotencyKey: req.body.idempotencyKey,
      discountCode: req.body.discountCode
    });

    // clear cart
    await pool.query(`DELETE FROM cart_items WHERE cart_id=$1`, [cartId]);
    res.status(201).json(result);
  } catch (e) { next(e); }
});

// Simulated payment for demo (in real life: redirect to provider)
checkoutRouter.post('/:orderId/pay', requireAuth, async (req, res, next) => {
  try {
    const { markPaid } = await import('../services/checkout.service');
    const r = await markPaid(req.params.orderId, `mock_${req.params.orderId}`, 0);
    res.json(r);
  } catch (e) { next(e); }
});