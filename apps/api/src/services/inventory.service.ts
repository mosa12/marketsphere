import { PoolClient } from 'pg';
import { AppError } from '../middleware/errorHandler';

/**
 * Reserve stock. Uses row-level locks to prevent overselling.
 * MUST be called inside a transaction.
 */
export async function reserve(
  client: PoolClient,
  variantId: string,
  quantity: number,
  expiresInSec = 600
): Promise<{ reservationId: string; warehouseId: string }> {
  // Find a warehouse with enough free stock, locking the row
  const { rows } = await client.query(
    `SELECT warehouse_id, on_hand, reserved
       FROM inventory
      WHERE variant_id = $1
        AND on_hand - reserved >= $2
      ORDER BY warehouse_id
      FOR UPDATE SKIP LOCKED
      LIMIT 1`,
    [variantId, quantity]
  );
  if (rows.length === 0) {
    throw new AppError(409, 'OUT_OF_STOCK', 'Not enough stock for variant');
  }
  const { warehouse_id } = rows[0];

  await client.query(
    `UPDATE inventory SET reserved = reserved + $1
      WHERE variant_id = $2 AND warehouse_id = $3`,
    [quantity, variantId, warehouse_id]
  );

  const { rows: rRows } = await client.query(
    `INSERT INTO reservations (variant_id, warehouse_id, quantity, expires_at)
     VALUES ($1, $2, $3, now() + ($4 || ' seconds')::interval)
     RETURNING id`,
    [variantId, warehouse_id, quantity, expiresInSec]
  );

  await client.query(
    `INSERT INTO stock_ledger (variant_id, warehouse_id, delta, reason, ref_id)
     VALUES ($1, $2, $3, 'reserve', $4)`,
    [variantId, warehouse_id, -quantity, rRows[0].id]
  );

  return { reservationId: rRows[0].id, warehouseId: warehouse_id };
}

export async function releaseAllForOrder(client: PoolClient, orderId: string) {
  const { rows } = await client.query(
    `UPDATE reservations SET status='released'
      WHERE order_id=$1 AND status='active'
      RETURNING id, variant_id, warehouse_id, quantity`,
    [orderId]
  );
  for (const r of rows) {
    await client.query(
      `UPDATE inventory SET reserved = reserved - $1
        WHERE variant_id=$2 AND warehouse_id=$3`,
      [r.quantity, r.variant_id, r.warehouse_id]
    );
    await client.query(
      `INSERT INTO stock_ledger (variant_id, warehouse_id, delta, reason, ref_id)
       VALUES ($1,$2,$3,'release',$4)`,
      [r.variant_id, r.warehouse_id, r.quantity, r.id]
    );
  }
}

export async function consumeForOrder(client: PoolClient, orderId: string) {
  const { rows } = await client.query(
    `UPDATE reservations SET status='consumed'
      WHERE order_id=$1 AND status='active'
      RETURNING id, variant_id, warehouse_id, quantity`,
    [orderId]
  );
  for (const r of rows) {
    await client.query(
      `UPDATE inventory
          SET on_hand = on_hand - $1, reserved = reserved - $1
        WHERE variant_id=$2 AND warehouse_id=$3`,
      [r.quantity, r.variant_id, r.warehouse_id]
    );
    await client.query(
      `INSERT INTO stock_ledger (variant_id, warehouse_id, delta, reason, ref_id)
       VALUES ($1,$2,$3,'consume',$4)`,
      [r.variant_id, r.warehouse_id, -r.quantity, r.id]
    );
  }
}