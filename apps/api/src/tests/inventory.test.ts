import { withTx } from '../db';
import { reserve } from '../services/inventory.service';
import { pool } from '../db';

const LAST_VARIANT = '55555555-5555-5555-5555-555555555553';

afterAll(async () => { await pool.end(); });

test('cannot over-reserve', async () => {
  await expect(withTx(c => reserve(c, LAST_VARIANT, 5)))
    .rejects.toThrow(/Not enough stock/);
});