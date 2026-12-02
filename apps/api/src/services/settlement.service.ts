import { pool } from '../db';

export async function computeSettlements(sellerId: string, start: string, end: string) {
  const { rows } = await pool.query(
    `SELECT
       COALESCE(SUM(oi.unit_price_cents * oi.quantity),0)::int AS gross,
       COALESCE(SUM(oi.commission_cents),0)::int AS commission
     FROM order_items oi
     JOIN orders o ON o.id = oi.order_id
     WHERE oi.seller_id=$1 AND o.status IN ('paid','processing','shipped','delivered')
       AND o.created_at BETWEEN $2 AND $3`,
    [sellerId, start, end]
  );
  const gross = rows[0].gross, commission = rows[0].commission;
  const net = gross - commission;
  const ins = await pool.query(
    `INSERT INTO seller_settlements (seller_id, period_start, period_end, gross_cents, commission_cents, net_cents)
     VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
    [sellerId, start, end, gross, commission, net]
  );
  return ins.rows[0];
}