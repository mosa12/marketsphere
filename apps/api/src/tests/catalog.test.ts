import request from 'supertest';
import { createApp } from '../app';
import { pool } from '../db';

const app = createApp();
afterAll(async () => { await pool.end(); });

test('lists products', async () => {
  const r = await request(app).get('/api/products');
  expect(r.status).toBe(200);
  expect(r.body.data.length).toBeGreaterThan(0);
});

test('404 for unknown product', async () => {
  const r = await request(app).get('/api/products/nope');
  expect(r.status).toBe(404);
});