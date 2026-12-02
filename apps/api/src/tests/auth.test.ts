import request from 'supertest';
import { createApp } from '../app';
import { pool } from '../db';

const app = createApp();
afterAll(async () => { await pool.end(); });

test('login fails with bad password', async () => {
  const r = await request(app).post('/api/auth/login').send({ email: 'customer@market.test', password: 'wrong' });
  expect(r.status).toBe(401);
});

test('login succeeds with correct password', async () => {
  const r = await request(app).post('/api/auth/login').send({ email: 'customer@market.test', password: 'Password123!' });
  expect(r.status).toBe(200);
  expect(r.body.accessToken).toBeTruthy();
});