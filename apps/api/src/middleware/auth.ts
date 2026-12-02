import jwt from 'jsonwebtoken';
import { Request, Response, NextFunction } from 'express';
import { config } from '../config';
import { AppError } from './errorHandler';

export interface JwtUser { sub: string; role: string; email: string; sellerId?: string }

export function signAccess(user: JwtUser) {
  return jwt.sign(user, config.jwtSecret, { expiresIn: '15m' });
}
export function signRefresh(user: JwtUser) {
  return jwt.sign(user, config.jwtRefreshSecret, { expiresIn: '7d' });
}
export function verifyAccess(token: string): JwtUser {
  return jwt.verify(token, config.jwtSecret) as JwtUser;
}

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.header('authorization') || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) return next(new AppError(401, 'UNAUTHORIZED', 'Missing token'));
  try {
    req.user = verifyAccess(token);
    next();
  } catch {
    next(new AppError(401, 'UNAUTHORIZED', 'Invalid or expired token'));
  }
}