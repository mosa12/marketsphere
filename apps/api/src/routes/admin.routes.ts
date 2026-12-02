import { Router } from 'express';
import { pool } from '../db';
import { requireAuth } from '../middleware/auth';
import { requireRole } from '../middleware/rbac';

export const adminRouter = Router();

adminRouter.get('/stats', requireAuth, requireRole('admin'), async (_req, res, next) => {
  try {
    const [u, s, o, gmv] = await Promise.all([
      pool.query(`SELECT count(*)::int AS c FROM users`),
      pool.query(`SELECT count(*)::int AS c FROM sellers`),
      pool.query(`SELECT count(*)::int AS c FROM orders`),
      pool.query(`SELECT COALESCE(SUM(total_cents),0)::int AS c FROM orders WHERE status IN ('paid','shipped','delivered','processing')`)
    ]);
    res.json({ users: u.rows[0].c, sellers: s.rows[0].c, orders: o.rows[0].c, gmvCents: gmv.rows[0].c });
  } catch (e) { next(e); }
});