import { Router } from 'express';
import { z } from 'zod';
import { pool } from '../db';
import { requireAuth } from '../middleware/auth';
import { requireRole } from '../middleware/rbac';
import { validate } from '../middleware/validate';

export const sellersRouter = Router();

// Public seller list
sellersRouter.get('/', async (_req, res, next) => {
  try {
    const { rows } = await pool.query(`SELECT id, store_name, status FROM sellers WHERE status='active'`);
    res.json({ data: rows });
  } catch (e) { next(e); }
});

// Seller's own dashboard summary
sellersRouter.get('/me/summary', requireAuth, requireRole('seller', 'admin'), async (req, res, next) => {
  try {
    const sellerId = req.user!.sellerId;
    const [products, orders, revenue] = await Promise.all([
      pool.query(`SELECT count(*)::int AS c FROM products WHERE seller_id=$1`, [sellerId]),
      pool.query(`SELECT count(DISTINCT oi.order_id)::int AS c FROM order_items oi WHERE oi.seller_id=$1`, [sellerId]),
      pool.query(
        `SELECT COALESCE(SUM(oi.unit_price_cents*oi.quantity),0)::int AS s FROM order_items oi
          JOIN orders o ON o.id=oi.order_id
          WHERE oi.seller_id=$1 AND o.status IN ('paid','shipped','delivered','processing')`,
        [sellerId])
    ]);
    res.json({
      products: products.rows[0].c,
      orders: orders.rows[0].c,
      grossRevenueCents: revenue.rows[0].s
    });
  } catch (e) { next(e); }
});

// Admin: settle
sellersRouter.post('/:id/settle', requireAuth, requireRole('admin'), validate({
  body: z.object({ start: z.string(), end: z.string() })
}), async (req, res, next) => {
  try {
    const { computeSettlements } = require('../services/settlement.service');
    const s = await computeSettlements(req.params.id, req.body.start, req.body.end);
    res.json({ settlement: s });
  } catch (e) { next(e); }
});