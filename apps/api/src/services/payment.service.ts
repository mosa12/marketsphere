import { pool } from '../db';
import { markPaid } from './checkout.service';
import crypto from 'crypto';
import { config } from '../config';
import { AppError } from '../middleware/errorHandler';

/**
 * Mock signature scheme: HMAC-SHA256(body) with STRIPE_WEBHOOK_SECRET.
 * In production: swap for stripe.webhooks.constructEvent.
 */
export function verifySignature(rawBody: string, signature: string): boolean {
  const expected = crypto.createHmac('sha256', config.stripeWebhookSecret).update(rawBody).digest('hex');
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature || ''));
}

export async function handleWebhook(eventId: string, rawBody: string, payload: any) {
  // Dedupe by (provider,event_id)
  const { rows } = await pool.query(
    `INSERT INTO webhook_events (provider, event_id, payload)
     VALUES ('stripe',$1,$2)
     ON CONFLICT (provider,event_id) DO NOTHING
     RETURNING id`,
    [eventId, payload]
  );
  if (rows.length === 0) return { duplicate: true };

  if (payload.type === 'payment_intent.succeeded') {
    const orderId = payload.data.object.metadata.orderId;
    const providerId = payload.data.object.id;
    const amount = payload.data.object.amount;
    await markPaid(orderId, providerId, amount);
  }
  if (payload.type === 'charge.refunded') {
    const orderId = payload.data.object.metadata.orderId;
    await pool.query(
      `UPDATE orders SET status='refunded' WHERE id=$1 AND status IN ('paid','processing','shipped','delivered')`,
      [orderId]
    );
  }
  await pool.query(`UPDATE webhook_events SET processed_at=now() WHERE event_id=$1`, [eventId]);
  return { duplicate: false };
}