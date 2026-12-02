import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { pool } from '../db';
import { signAccess, signRefresh, verifyAccess } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { AppError } from '../middleware/errorHandler';
import { loginLimiter } from '../middleware/rateLimit';
import jwt from 'jsonwebtoken';
import { config } from '../config';

export const authRouter = Router();

const registerSchema = z.object({
  body: z.object({
    email: z.string().email(),
    password: z.string().min(8),
    name: z.string().min(1),
    role: z.enum(['customer', 'seller']).default('customer'),
    storeName: z.string().optional()
  })
});

// @ts-ignore -- ZodObject + .default() inference; runtime parse still enforces schema
authRouter.post('/register', validate(registerSchema), async (req, res, next) => {
  try {
    const { email, password, name, role, storeName } = req.body;
    const hash = await bcrypt.hash(password, 10);
    const { rows } = await pool.query(
      `INSERT INTO users (email, password_hash, role, name) VALUES ($1,$2,$3,$4) RETURNING id,email,role,name`,
      [email, hash, role, name]
    );
    const u = rows[0];
    let sellerId: string | undefined;
    if (role === 'seller') {
      const s = await pool.query(
        `INSERT INTO sellers (user_id, store_name) VALUES ($1,$2) RETURNING id`,
        [u.id, storeName || `${name}'s Store`]
      );
      sellerId = s.rows[0].id;
    }
    const payload = { sub: u.id, email: u.email, role: u.role, sellerId };
    res.status(201).json({ user: u, accessToken: signAccess(payload), refreshToken: signRefresh(payload) });
  } catch (e: any) {
    if (e.code === '23505') return next(new AppError(409, 'EMAIL_TAKEN', 'Email already registered'));
    next(e);
  }
});

authRouter.post('/login', loginLimiter, validate({
  body: z.object({ email: z.string().email(), password: z.string() })
}), async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const { rows } = await pool.query(
      `SELECT u.*, s.id as seller_id FROM users u LEFT JOIN sellers s ON s.user_id=u.id WHERE u.email=$1`,
      [email]
    );
    if (rows.length === 0) throw new AppError(401, 'BAD_CREDENTIALS', 'Invalid email or password');
    const u = rows[0];
    const ok = await bcrypt.compare(password, u.password_hash);
    if (!ok) throw new AppError(401, 'BAD_CREDENTIALS', 'Invalid email or password');
    const payload = { sub: u.id, email: u.email, role: u.role, sellerId: u.seller_id || undefined };
    res.json({ user: { id: u.id, email: u.email, role: u.role, name: u.name }, accessToken: signAccess(payload), refreshToken: signRefresh(payload) });
  } catch (e) { next(e); }
});

authRouter.post('/refresh', validate({ body: z.object({ refreshToken: z.string() }) }), (req, res, next) => {
  try {
    const p: any = jwt.verify(req.body.refreshToken, config.jwtRefreshSecret);
    const payload = { sub: p.sub, email: p.email, role: p.role, sellerId: p.sellerId };
    res.json({ accessToken: signAccess(payload) });
  } catch { next(new AppError(401, 'INVALID_REFRESH', 'Invalid refresh token')); }
});

authRouter.get('/me', (req, res, next) => {
  try {
    const header = req.header('authorization') || '';
    const token = header.split(' ')[1];
    if (!token) throw new AppError(401, 'UNAUTHORIZED', 'No token');
    res.json({ user: verifyAccess(token) });
  } catch (e) { next(e); }
});