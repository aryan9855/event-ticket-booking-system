import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env';
import { prisma } from './db/prisma';
import { createAuthRouter } from './features/auth/auth.routes';
import {
  createBookingsRouter,
  createEventBookingRouter,
} from './features/bookings/bookings.routes';
import { createEventsRouter } from './features/events/events.routes';
import { errorHandler } from './shared/errors';

export function createApp() {
  const app = express();

  const allowedOrigins = env.CORS_ORIGIN.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.use(helmet());
  app.use(cors({ origin: allowedOrigins.length === 1 ? allowedOrigins[0] : allowedOrigins }));
  app.use(express.json());

  app.get('/api/health', async (_req, res, next) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      res.status(200).json({ status: 'ok', database: 'connected' });
    } catch (err) {
      next(err);
    }
  });

  app.use('/api/auth', createAuthRouter());
  app.use('/api/events', createEventBookingRouter());
  app.use('/api/events', createEventsRouter());
  app.use('/api/bookings', createBookingsRouter());

  app.use((_req, res) => {
    res.status(404).json({
      error: {
        code: 'NOT_FOUND',
        message: 'Route not found',
      },
    });
  });

  app.use(errorHandler);

  return app;
}
