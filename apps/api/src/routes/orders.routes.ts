import { Router } from 'express';
import { pool } from '../db';
import { requireAuth } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';

export const ordersRouter = Router();

ordersRouter.get('/', requireAuth, async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT o.id, o.status, o.total_cents, o.created_at
         FROM orders o WHERE o.user_id=$1 ORDER BY o.created_at DESC`, [req.user!.sub]);
    res.json({ data: rows });
  } catch (e) { next(e); }
});

ordersRouter.get('/:id', requireAuth, async (req, res, next) => {
  try {
    const order = await pool.query(
      `SELECT * FROM orders WHERE id=$1 AND user_id=$2`, [req.params.id, req.user!.sub]);
    if (!order.rows.length) throw new AppError(404, 'NOT_FOUND', 'Order not found');
    const items = await pool.query(
      `SELECT oi.*, v.name AS variant_name, v.sku, p.title
         FROM order_items oi
         JOIN product_variants v ON v.id=oi.variant_id
         JOIN products p ON p.id=v.product_id
        WHERE oi.order_id=$1`, [req.params.id]);
    res.json({ ...order.rows[0], items: items.rows });
  } catch (e) { next(e); }
});

// Warehouse: advance shipment
ordersRouter.post('/:id/advance', requireAuth, async (req, res, next) => {
  try {
    if (!['warehouse', 'admin'].includes(req.user!.role)) throw new AppError(403, 'FORBIDDEN', 'Only warehouse/admin');
    const transitions: Record<string, string> = { paid: 'processing', processing: 'shipped', shipped: 'delivered' };
    const cur = (await pool.query(`SELECT status FROM orders WHERE id=$1`, [req.params.id])).rows[0];
    if (!cur) throw new AppError(404, 'NOT_FOUND', 'Order not found');
    const nextStatus = transitions[cur.status];
    if (!nextStatus) throw new AppError(409, 'INVALID_TRANSITION', `Cannot advance from ${cur.status}`);
    await pool.query(`UPDATE orders SET status=$1 WHERE id=$2`, [nextStatus, req.params.id]);
    if (nextStatus === 'shipped') {
      await pool.query(`INSERT INTO shipments (order_id, tracking) VALUES ($1,$2)`,
        [req.params.id, `TRK${Date.now()}`]);
    }
    res.json({ status: nextStatus });
  } catch (e) { next(e); }
});