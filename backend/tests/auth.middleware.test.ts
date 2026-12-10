import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { env } from '../src/config/env';
import { prisma } from '../src/db/prisma';
import { seedAdmin } from '../src/db/seed';
import { authenticate, requireAdmin } from '../src/shared/auth.middleware';
import { errorHandler } from '../src/shared/errors';
import { resetDatabase } from './helpers/db';

function buildTestApp() {
  const app = express();
  app.get('/protected', authenticate, (req, res) => {
    res.json({ user: req.user });
  });
  app.get('/admin-only', authenticate, requireAdmin, (_req, res) => {
    res.json({ ok: true });
  });
  app.use(errorHandler);
  return app;
}

describe('Auth Middleware & Admin Seed', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  describe('authenticate', () => {
    it('returns 401 when Authorization header is missing', async () => {
      const app = buildTestApp();
      const res = await request(app).get('/protected');
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('returns 401 when token is malformed or signed with wrong secret', async () => {
      const app = buildTestApp();
      const badToken = jwt.sign({ sub: 'u1', role: 'USER', email: 'a@b.com' }, 'wrong-secret');
      const res = await request(app)
        .get('/protected')
        .set('Authorization', `Bearer ${badToken}`);
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('attaches user to request for valid JWT', async () => {
      const app = buildTestApp();
      const token = jwt.sign({ sub: 'user-1', role: 'USER', email: 'u@test.com' }, env.JWT_SECRET);
      const res = await request(app)
        .get('/protected')
        .set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(200);
      expect(res.body.user).toEqual({ id: 'user-1', role: 'USER', email: 'u@test.com' });
    });
  });

  describe('requireAdmin', () => {
    it('returns 403 for non-admin user', async () => {
      const app = buildTestApp();
      const token = jwt.sign({ sub: 'user-1', role: 'USER', email: 'u@test.com' }, env.JWT_SECRET);
      const res = await request(app)
        .get('/admin-only')
        .set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('FORBIDDEN');
    });

    it('allows ADMIN user', async () => {
      const app = buildTestApp();
      const token = jwt.sign({ sub: 'admin-1', role: 'ADMIN', email: 'a@test.com' }, env.JWT_SECRET);
      const res = await request(app)
        .get('/admin-only')
        .set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ ok: true });
    });
  });

  describe('seedAdmin', () => {
    it('creates admin from env idempotently', async () => {
      await seedAdmin();
      await seedAdmin();

      const admins = await prisma.user.findMany({ where: { role: 'ADMIN' } });
      expect(admins).toHaveLength(1);
      expect(admins[0]?.email).toBe('admin@eventbook.test');
    });
  });
});
