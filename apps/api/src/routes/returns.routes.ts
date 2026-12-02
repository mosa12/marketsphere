import { Router } from 'express';
import { z } from 'zod';
import { pool, withTx } from '../db';
import { requireAuth } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { AppError } from '../middleware/errorHandler';
import { releaseAllForOrder } from '../services/inventory.service';

export const returnsRouter = Router();

returnsRouter.post('/', requireAuth, validate({
  body: z.object({ orderId: z.string().uuid(), reason: z.string().min(2) })
}), async (req, res, next) => {
  try {
    const order = (await pool.query(
      `SELECT * FROM orders WHERE id=$1 AND user_id=$2`, [req.body.orderId, req.user!.sub])).rows[0];
    if (!order) throw new AppError(404, 'NOT_FOUND', 'Order not found');
    if (!['paid', 'shipped', 'delivered', 'processing'].includes(order.status))
      throw new AppError(409, 'INVALID_STATE', 'Order not returnable');

    const result = await withTx(async (client) => {
      const r = await client.query(
        `INSERT INTO returns (order_id, reason, refund_cents) VALUES ($1,$2,$3) RETURNING *`,
        [order.id, req.body.reason, order.total_cents]);
      await client.query(`UPDATE orders SET status='refunded' WHERE id=$1`, [order.id]);
      return r.rows[0];
    });
    res.status(201).json({ return: result });
  } catch (e) { next(e); }
});

returnsRouter.get('/mine', requireAuth, async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT r.* FROM returns r JOIN orders o ON o.id=r.order_id
        WHERE o.user_id=$1 ORDER BY r.created_at DESC`, [req.user!.sub]);
    res.json({ data: rows });
  } catch (e) { next(e); }
});