import { Request, Response, NextFunction } from 'express';
import { AppError } from './errorHandler';

export function requireRole(...roles: string[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) return next(new AppError(401, 'UNAUTHORIZED', 'Auth required'));
    if (!roles.includes(req.user.role)) return next(new AppError(403, 'FORBIDDEN', 'Insufficient role'));
    next();
  };
}

export function requireSellerOwnership(getSellerId: (req: Request) => string | undefined) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) return next(new AppError(401, 'UNAUTHORIZED', 'Auth required'));
    if (req.user.role === 'admin') return next();
    const owner = getSellerId(req);
    if (req.user.role !== 'seller' || !owner || owner !== req.user.sellerId) {
      return next(new AppError(403, 'FORBIDDEN', 'Not owner of this resource'));
    }
    next();
  };
}