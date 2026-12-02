import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import pinoHttp from 'pino-http';
import path from 'path';
import YAML from 'yamljs';
import swaggerUi from 'swagger-ui-express';

import { requestId } from './middleware/requestId';
import { errorHandler, notFound } from './middleware/errorHandler';
import { apiLimiter } from './middleware/rateLimit';

import { authRouter } from './routes/auth.routes';
import { sellersRouter } from './routes/sellers.routes';
import { catalogRouter } from './routes/catalog.routes';
import { cartRouter } from './routes/cart.routes';
import { checkoutRouter } from './routes/checkout.routes';
import { ordersRouter } from './routes/orders.routes';
import { returnsRouter } from './routes/returns.routes';
import { reviewsRouter } from './routes/reviews.routes';
import { paymentRouter } from './routes/payment.routes';
import { adminRouter } from './routes/admin.routes';
import { demoRouter } from './routes/demo.routes';

export function createApp() {
  const app = express();
  app.use(helmet());
  app.use(cors({ origin: true, credentials: true }));
  app.use(requestId);
  app.use(pinoHttp({ quietReqLogger: true }));

  // Raw body for webhook signature (must be BEFORE express.json)
  app.use('/api/payment/webhook', express.raw({ type: 'application/json', limit: '1mb' }), (req, _res, next) => {
    (req as any).rawBody = req.body.toString('utf8'); next();
  });

  app.use(express.json({ limit: '1mb' }));
  app.use('/api', apiLimiter);

  app.get('/api/health', (_req, res) => res.json({ ok: true, ts: new Date().toISOString() }));
  app.get('/api/ready', async (_req, res) => {
    try { const { pool } = await import('./db'); await pool.query('SELECT 1'); res.json({ ok: true }); }
    catch { res.status(503).json({ ok: false }); }
  });

  app.use('/api/auth', authRouter);
  app.use('/api/sellers', sellersRouter);
  app.use('/api', catalogRouter);
  app.use('/api/cart', cartRouter);
  app.use('/api/checkout', checkoutRouter);
  app.use('/api/orders', ordersRouter);
  app.use('/api/returns', returnsRouter);
  app.use('/api/reviews', reviewsRouter);
  app.use('/api/payment', paymentRouter);
  app.use('/api/admin', adminRouter);
  app.use('/api/_demo', demoRouter);

  // Swagger
  try {
    const doc = YAML.load(path.resolve(__dirname, '../../../docs/openapi.yaml'));
    app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(doc));
  } catch { /* ignore if missing in container */ }

  app.use(notFound);
  app.use(errorHandler);
  return app;
}