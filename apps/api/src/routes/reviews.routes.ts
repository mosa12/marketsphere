import { Router } from 'express';
import { z } from 'zod';
import { pool } from '../db';
import { requireAuth } from '../middleware/auth';
import { validate } from '../middleware/validate';

export const reviewsRouter = Router();

reviewsRouter.post('/', requireAuth, validate({
  body: z.object({ productId: z.string().uuid(), rating: z.number().int().min(1).max(5), body: z.string().default('') })
}), async (req, res, next) => {
  try {
    const { productId, rating, body } = req.body;
    const { rows } = await pool.query(
      `INSERT INTO reviews (product_id, user_id, rating, body) VALUES ($1,$2,$3,$4) RETURNING *`,
      [productId, req.user!.sub, rating, body]);
    res.status(201).json({ review: rows[0] });
  } catch (e) { next(e); }
});