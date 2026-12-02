import { Worker } from 'bullmq';
import { pool } from '../db';
import { config } from '../config';

// BullMQ worker that releases expired reservations
export const startReservationWorker = () => {
  const w = new Worker('reservation-expiry', async () => {
    const { rows } = await pool.query(`
      WITH expired AS (
        UPDATE reservations SET status='expired'
         WHERE status='active' AND expires_at < now()
        RETURNING id, variant_id, warehouse_id, quantity
      )
      UPDATE inventory i
         SET reserved = GREATEST(0, i.reserved - e.quantity)
        FROM expired e
       WHERE i.variant_id=e.variant_id AND i.warehouse_id=e.warehouse_id
      RETURNING e.id`);
    return rows.length;
  }, { connection: { host: 'redis', port: 6379 } });
  w.on('failed', (job, err) => console.error('[expiry worker]', job?.id, err));
  return w;
};

// Also run a cheap in-process sweep every 60s so demo doesn't depend on BullMQ scheduling
export const startSweep = () => {
  setInterval(async () => {
    try { await pool.query(`UPDATE reservations SET status='expired' WHERE status='active' AND expires_at < now()`); } catch {}
  }, 60_000).unref?.();
};