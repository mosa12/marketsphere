import { handleWebhook } from '../services/payment.service';
import { pool } from '../db';

afterAll(async () => { await pool.end(); });

test('duplicate webhook is ignored', async () => {
  const payload = {
    id: `evt_test_${Date.now()}`, type: 'payment_intent.succeeded',
    data: { object: { id: `pi_${Date.now()}`, amount: 100, metadata: { orderId: '00000000-0000-0000-0000-000000000000' } } }
  };
  const first = await handleWebhook(payload.id, JSON.stringify(payload), payload);
  const second = await handleWebhook(payload.id, JSON.stringify(payload), payload);
  expect(first.duplicate).toBe(false);
  expect(second.duplicate).toBe(true);
});