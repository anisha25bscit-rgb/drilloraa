import dotenv from 'dotenv';
dotenv.config();

import { connectDB, disconnectDB, getConnectionMode } from './config/db.js';
import { createApp } from './app.js';
import { seedDatabase } from './seed/seed.js';

const PORT = Number(process.env.PORT) || 5000;

async function start() {
  await connectDB();
  const seedResult = await seedDatabase();
  if (seedResult.seeded) {
    console.log(`[seed] Demo data ready: ${JSON.stringify(seedResult.counts)}`);
    console.log('[seed] Admin login: admin@drillora.app / Drillora@2026');
  }

  const app = createApp();
  const server = app.listen(PORT, () => {
    console.log(`[server] Drillora API listening on http://localhost:${PORT}`);
    console.log(`[server] Database mode: ${getConnectionMode()}`);
    console.log(`[server] Frontend dev server: http://localhost:5173`);
  });

  let closing = false;
  const shutdown = async (signal) => {
    if (closing) return;
    closing = true;
    console.log(`\n[server] ${signal} received, shutting down...`);
    server.close(async () => {
      await disconnectDB().catch(() => {});
      process.exit(0);
    });
    setTimeout(() => process.exit(0), 5000).unref();
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start().catch((error) => {
  console.error('[server] Failed to start:', error);
  process.exit(1);
});
