import { createApp } from './app';
import { config } from './config';
import { startReservationWorker, startSweep } from './jobs/reservationExpiry.worker';

const app = createApp();
const server = app.listen(config.port, () => {
  console.log(`[api] listening on :${config.port}`);
  startReservationWorker();
  startSweep();
});

const shutdown = async (signal: string) => {
  console.log(`[api] ${signal}, shutting down`);
  server.close(async () => {
    const { pool } = await import('./db');
    await pool.end().catch(() => {});
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10_000).unref();
};
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));