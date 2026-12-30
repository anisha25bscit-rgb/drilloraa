import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import { isDatabaseReady, getConnectionMode } from './config/db.js';
import { errorHandler, notFound } from './middleware/error.js';
import activityRoutes from './routes/activity.js';
import authRoutes from './routes/auth.js';
import dashboardRoutes from './routes/dashboard.js';
import drillRoutes from './routes/preparedness.js';
import incidentRoutes from './routes/incidents.js';
import reservationRoutes from './routes/reservations.js';
import { requestsRouter, resourcesRouter } from './routes/resources.js';
import shelterRoutes from './routes/shelters.js';
import teamRoutes from './routes/teams.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function createApp() {
  const app = express();
  const configuredOrigins = (process.env.CLIENT_ORIGIN || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.disable('x-powered-by');
  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
    })
  );
  app.use(compression());
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || configuredOrigins.includes(origin)) return callback(null, true);
        try {
          const { hostname } = new URL(origin);
          return callback(null, hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]');
        } catch {
          return callback(null, false);
        }
      },
    })
  );
  app.use(express.json({ limit: '1mb' }));

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 80,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { message: 'Too many attempts. Please wait a few minutes and try again.' },
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'drillora-api',
      database: { ready: isDatabaseReady(), mode: getConnectionMode() },
      time: new Date().toISOString(),
    });
  });

  app.use('/api/auth/login', authLimiter);
  app.use('/api/auth/register', authLimiter);
  app.use('/api/auth', authRoutes);
  app.use('/api/dashboard', dashboardRoutes);
  app.use('/api/incidents', incidentRoutes);
  app.use('/api/shelters', shelterRoutes);
  app.use('/api/reservations', reservationRoutes);
  app.use('/api/resources', resourcesRouter);
  app.use('/api/resource-requests', requestsRouter);
  app.use('/api/teams', teamRoutes);
  app.use('/api/drills', drillRoutes);
  app.use('/api/activity', activityRoutes);

  app.use('/api', notFound);

  const distPath = path.resolve(__dirname, '../dist');
  const indexHtml = path.join(distPath, 'index.html');
  if (fs.existsSync(indexHtml)) {
    app.use(express.static(distPath, { maxAge: '1h', index: false }));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) return next();
      return res.sendFile(indexHtml);
    });
  }

  app.use(errorHandler);
  return app;
}
