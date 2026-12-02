import { Router } from 'express';
import { z } from 'zod';
import { pool } from '../db';
import { requireAuth } from '../middleware/auth';
import { requireRole } from '../middleware/rbac';
import { validate } from '../middleware/validate';
import { AppError } from '../middleware/errorHandler';
import { redis } from '../redis';
import { recommend } from '../services/pricing.client';

export const catalogRouter = Router();

// Public: list products with search & filter & pagination
catalogRouter.get('/products', async (req, res, next) => {
  try {
    const q = String(req.query.q || '').trim();
    const category = req.query.category ? String(req.query.category) : undefined;
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(50, Math.max(1, Number(req.query.limit || 12)));
    const offset = (page - 1) * limit;

    const where: string[] = ['p.active=true'];
    const args: any[] = [];
    if (q) { args.push(`%${q}%`); where.push(`(p.title ILIKE $${args.length} OR p.description ILIKE $${args.length})`); }
    if (category) { args.push(category); where.push(`p.category=$${args.length}`); }

    const total = await pool.query(`SELECT count(*)::int AS c FROM products p WHERE ${where.join(' AND ')}`, args);
    args.push(limit, offset);
    const rows = await pool.query(
      `SELECT p.id, p.slug, p.title, p.category, p.image_url,
              MIN(v.price_cents)::int AS min_price_cents,
              COUNT(v.id)::int AS variant_count
         FROM products p LEFT JOIN product_variants v ON v.product_id=p.id
        WHERE ${where.join(' AND ')}
        GROUP BY p.id ORDER BY p.created_at DESC
        LIMIT $${args.length - 1} OFFSET $${args.length}`,
      args
    );
    res.json({ data: rows.rows, page, limit, total: total.rows[0].c });
  } catch (e) { next(e); }
});

catalogRouter.get('/products/:slug', async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT p.*, s.store_name FROM products p JOIN sellers s ON s.id=p.seller_id
        WHERE p.slug=$1 AND p.active=true`, [req.params.slug]);
    if (!rows.length) throw new AppError(404, 'NOT_FOUND', 'Product not found');
    const p = rows[0];
    const variants = await pool.query(
      `SELECT v.*, COALESCE(SUM(i.on_hand - i.reserved),0)::int AS available
         FROM product_variants v
         LEFT JOIN inventory i ON i.variant_id=v.id
        WHERE v.product_id=$1
        GROUP BY v.id ORDER BY v.name`, [p.id]);
    const reviews = await pool.query(
      `SELECT r.*, u.name as author FROM reviews r JOIN users u ON u.id=r.user_id
        WHERE r.product_id=$1 ORDER BY r.created_at DESC`, [p.id]);
    res.json({ ...p, variants: variants.rows, reviews: reviews.rows });
  } catch (e) { next(e); }
});

// Seller: create product
catalogRouter.post('/seller/products', requireAuth, requireRole('seller', 'admin'), validate({
  body: z.object({
    title: z.string().min(1),
    slug: z.string().min(2),
    description: z.string().optional().default(''),
    category: z.string().optional().default('misc'),
    imageUrl: z.string().url().optional(),
    variants: z.array(z.object({
      sku: z.string().min(1),
      name: z.string().min(1),
      priceCents: z.number().int().nonnegative()
    })).min(1)
  })
}), async (req, res, next) => {
  try {
    const sellerId = req.user!.sellerId;
    const b = req.body;
    const product = await pool.query(
      `INSERT INTO products (seller_id, slug, title, description, category, image_url)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING id, slug`,
      [sellerId, b.slug, b.title, b.description, b.category, b.imageUrl || null]
    );
    const pid = product.rows[0].id;
    // default warehouse
    const wh = await pool.query(`SELECT id FROM warehouses WHERE seller_id=$1 LIMIT 1`, [sellerId]);
    const warehouseId = wh.rows[0]?.id;
    for (const v of b.variants) {
      const rv = await pool.query(
        `INSERT INTO product_variants (product_id, sku, name, price_cents) VALUES ($1,$2,$3,$4) RETURNING id`,
        [pid, v.sku, v.name, v.priceCents]);
      if (warehouseId) {
        await pool.query(
          `INSERT INTO inventory (variant_id, warehouse_id, on_hand, reserved) VALUES ($1,$2,0,0)`,
          [rv.rows[0].id, warehouseId]);
      }
    }
    res.status(201).json({ product });
  } catch (e: any) {
    if (e.code === '23505') return next(new AppError(409, 'DUPLICATE_SLUG', 'Slug or SKU already exists'));
    next(e);
  }
});

// Seller: stock adjust
catalogRouter.post('/seller/inventory/adjust', requireAuth, requireRole('seller', 'admin'), validate({
  body: z.object({ variantId: z.string().uuid(), delta: z.number().int() })
}), async (req, res, next) => {
  try {
    const { variantId, delta } = req.body;
    const wh = await pool.query(
      `SELECT i.warehouse_id FROM inventory i
         JOIN product_variants v ON v.id=i.variant_id
         JOIN products p ON p.id=v.product_id
        WHERE i.variant_id=$1 AND p.seller_id=$2 LIMIT 1`,
      [variantId, req.user!.sellerId]);
    if (!wh.rows.length) throw new AppError(403, 'NOT_OWNER', 'Not your variant');
    const warehouseId = wh.rows[0].warehouse_id;
    await pool.query(
      `UPDATE inventory SET on_hand = GREATEST(0, on_hand + $1) WHERE variant_id=$2 AND warehouse_id=$3`,
      [delta, variantId, warehouseId]);
    await pool.query(
      `INSERT INTO stock_ledger (variant_id, warehouse_id, delta, reason) VALUES ($1,$2,$3,'adjust')`,
      [variantId, warehouseId, delta]);
    res.json({ ok: true });
  } catch (e) { next(e); }
});

// Recommendations (calls FastAPI)
catalogRouter.get('/recommendations', requireAuth, async (req, res, next) => {
  try { res.json(await recommend(req.user!.sub)); } catch (e) { next(e); }
});