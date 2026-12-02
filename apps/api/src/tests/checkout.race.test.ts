import { checkout } from '../services/checkout.service';
import { pool } from '../db';

const LAST_VARIANT = '55555555-5555-5555-5555-555555555553';
const USER = '11111111-1111-1111-1111-111111111114';

afterAll(async () => { await pool.end(); });

test('last item race: only one success', async () => {
  const run = (key: string) =>
    checkout(USER, [{ variantId: LAST_VARIANT, quantity: 1 }], { idempotencyKey: key })
      .then(() => true).catch(() => false);
  const results = await Promise.all([run(`k1-${Date.now()}`), run(`k2-${Date.now()}`)]);
  expect(results.filter(Boolean).length).toBe(1);
});