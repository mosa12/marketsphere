import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';

export class AppError extends Error {
  status: number; code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status; this.code = code;
  }
}

export function notFound(_req: Request, res: Response) {
  res.status(404).json({ error: 'NOT_FOUND', message: 'Route not found' });
}

export function errorHandler(err: any, req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ZodError) {
    return res.status(400).json({
      error: 'VALIDATION_ERROR', requestId: req.id,
      issues: err.issues.map(i => ({ path: i.path.join('.'), message: i.message }))
    });
  }
  if (err instanceof AppError) {
    return res.status(err.status).json({ error: err.code, message: err.message, requestId: req.id });
  }
  req.log?.error?.(err);
  console.error('[error]', err);
  res.status(500).json({ error: 'INTERNAL', message: 'Unexpected error', requestId: req.id });
}