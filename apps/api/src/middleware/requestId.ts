import { v4 as uuid } from 'uuid';
import { Request, Response, NextFunction } from 'express';

declare global {
  namespace Express { interface Request { id: string; user?: any } }
}

export function requestId(req: Request, res: Response, next: NextFunction) {
  req.id = (req.header('x-request-id') || uuid()) as string;
  res.setHeader('x-request-id', req.id);
  next();
}