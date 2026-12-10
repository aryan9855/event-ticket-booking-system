import request from 'supertest';
import { createApp } from '../src/app';
import { prisma } from '../src/db/prisma';
import { seedAdmin } from '../src/db/seed';
import { resetDatabase } from './helpers/db';

const app = createApp();

async function setupUsersAndEvent() {
  await seedAdmin();
  const adminRes = await request(app).post('/api/auth/login').send({
    email: 'admin@eventbook.test',
    password: 'AdminPassword123!',
  });
  const userRes = await request(app).post('/api/auth/register').send({
    name: 'Regular User',
    email: 'user@example.com',
    password: 'Password123!',
  });

  const adminToken = adminRes.body.token as string;
  const userToken = userRes.body.token as string;
  const userId = userRes.body.user.id as string;

  const eventRes = await request(app)
    .post('/api/events')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      eventCode: 'EVT-100',
      name: 'Original Name',
      venue: 'Original Venue',
      category: 'CONCERT',
      dateTime: new Date(Date.now() + 7 * 86400_000).toISOString(),
      ticketPricePaise: 50000,
      seatsAvailable: 100,
    });

  return {
    adminToken,
    userToken,
    userId,
    event: eventRes.body.event as { id: string; eventCode: string; seatsAvailable: number },
  };
}

describe('Events API - Update, Delete & Add Seats', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  describe('PUT /api/events/:id', () => {
    it('updates event details as admin and returns 200', async () => {
      const { adminToken, event } = await setupUsersAndEvent();

      const res = await request(app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: ' evt-101 ',
          name: 'Updated Name',
          ticketPricePaise: 75000,
        });

      expect(res.status).toBe(200);
      expect(res.body.event).toMatchObject({
        id: event.id,
        eventCode: 'EVT-101',
        name: 'Updated Name',
        ticketPricePaise: 75000,
        seatsAvailable: 100,
      });
    });

    it('rejects changing seatsAvailable via PUT with 400', async () => {
      const { adminToken, event } = await setupUsersAndEvent();

      const res = await request(app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seatsAvailable: 999 });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('rejects past dateTime, duplicate eventCode, non-admin, and missing event', async () => {
      const { adminToken, userToken, event } = await setupUsersAndEvent();

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-200',
          name: 'Other Event',
          venue: 'Venue 2',
          category: 'SPORTS',
          dateTime: new Date(Date.now() + 8 * 86400_000).toISOString(),
          ticketPricePaise: 10000,
          seatsAvailable: 50,
        });

      const dupRes = await request(app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'evt-200' });
      expect(dupRes.status).toBe(409);

      const pastRes = await request(app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ dateTime: new Date(Date.now() - 60_000).toISOString() });
      expect(pastRes.status).toBe(400);

      const forbiddenRes = await request(app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ name: 'Hacked' });
      expect(forbiddenRes.status).toBe(403);

      const notFoundRes = await request(app)
        .put('/api/events/00000000-0000-4000-8000-000000000000')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Ghost' });
      expect(notFoundRes.status).toBe(404);
    });
  });

  describe('DELETE /api/events/:id', () => {
    it('deletes an event without bookings and returns 204', async () => {
      const { adminToken, event } = await setupUsersAndEvent();

      const res = await request(app)
        .delete(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(204);
      const inDb = await prisma.event.findUnique({ where: { id: event.id } });
      expect(inDb).toBeNull();
    });

    it('rejects deleting an event that has bookings with 409', async () => {
      const { adminToken, userId, event } = await setupUsersAndEvent();

      await prisma.booking.create({
        data: {
          userId,
          eventId: event.id,
          tickets: 2,
          totalPricePaise: 100000,
          status: 'CONFIRMED',
        },
      });

      const res = await request(app)
        .delete(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('EVENT_HAS_BOOKINGS');
    });

    it('rejects non-admin with 403 and missing event with 404', async () => {
      const { adminToken, userToken, event } = await setupUsersAndEvent();

      const forbidden = await request(app)
        .delete(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(forbidden.status).toBe(403);

      const notFound = await request(app)
        .delete('/api/events/00000000-0000-4000-8000-000000000000')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(notFound.status).toBe(404);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('adds seats atomically as admin and returns 200', async () => {
      const { adminToken, event } = await setupUsersAndEvent();

      const res = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 50 });

      expect(res.status).toBe(200);
      expect(res.body.event.seatsAvailable).toBe(150);
    });

    it('rejects invalid seat counts, non-admin, and missing event', async () => {
      const { adminToken, userToken, event } = await setupUsersAndEvent();

      const zeroRes = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 0 });
      expect(zeroRes.status).toBe(400);

      const floatRes = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 2.5 });
      expect(floatRes.status).toBe(400);

      const forbiddenRes = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ seats: 10 });
      expect(forbiddenRes.status).toBe(403);

      const notFoundRes = await request(app)
        .post('/api/events/00000000-0000-4000-8000-000000000000/add-seats')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 10 });
      expect(notFoundRes.status).toBe(404);
    });
  });
});
