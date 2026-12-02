import rateLimit from 'express-rate-limit';
export const apiLimiter = rateLimit({ windowMs: 60_000, limit: 300 });
export const loginLimiter = rateLimit({ windowMs: 15 * 60_000, limit: 20 });