import { Router } from 'express';
import { pool } from '../db';
import { checkout } from '../services/checkout.service';
import { requireAuth } from '../middleware/auth';
import { requireRole } from '../middleware/rbac';

export const demoRouter = Router();

/**
 * POST /api/_demo/race  (admin only)
 * Fires two concurrent checkouts for the last-item variant.
 * Exactly one should succeed.
 */
demoRouter.post('/race', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    const variant = (await pool.query(
      `SELECT i.variant_id FROM inventory i WHERE i.on_hand - i.reserved = 1 LIMIT 1`)).rows[0];
    if (!variant) return res.status(400).json({ error: 'NO_LAST_ITEM', message: 'Seed data missing' });

    // pick two customers (we'll use the same user for simplicity)
    const userId = req.user!.sub;

    const runCheckout = (key: string) =>
      checkout(userId, [{ variantId: variant.variant_id, quantity: 1 }], { idempotencyKey: key })
        .then(r => ({ ok: true, ...r }))
        .catch(e => ({ ok: false, code: e.code, message: e.message }));

    const [a, b] = await Promise.all([runCheckout(`raceA-${Date.now()}`), runCheckout(`raceB-${Date.now()}`)]);
    res.json({ attemptA: a, attemptB: b, winnerCount: [a, b].filter(x => x.ok).length });
  } catch (e) { next(e); }
});