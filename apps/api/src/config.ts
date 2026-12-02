import 'dotenv/config';

export const config = {
  port: Number(process.env.API_PORT || 4000),
  databaseUrl: process.env.DATABASE_URL!,
  redisUrl: process.env.REDIS_URL || 'redis://redis:6379',
  jwtSecret: process.env.JWT_SECRET || 'dev-secret',
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || 'dev-refresh',
  pyServiceUrl: process.env.PY_SERVICE_URL || 'http://py-service:8000',
  stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET || 'mock_webhook_secret',
  env: process.env.NODE_ENV || 'development'
};