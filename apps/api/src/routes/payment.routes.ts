import { Router } from 'express';
import { verifySignature, handleWebhook } from '../services/payment.service';
import { AppError } from '../middleware/errorHandler';

export const paymentRouter = Router();

/**
 * Webhook receiver (mounted with raw body parser)
 * Requires header: x-signature = HMAC-SHA256(rawBody, STRIPE_WEBHOOK_SECRET)
 */
paymentRouter.post('/webhook', async (req, res, next) => {
  try {
    const raw = (req as any).rawBody as string;
    const sig = req.header('x-signature') || '';
    if (!verifySignature(raw, sig)) throw new AppError(401, 'BAD_SIGNATURE', 'Invalid signature');
    const payload = JSON.parse(raw);
    const eventId = payload.id;
    if (!eventId) throw new AppError(400, 'BAD_EVENT', 'Missing event id');
    const r = await handleWebhook(eventId, raw, payload);
    res.json(r);
  } catch (e) { next(e); }
});