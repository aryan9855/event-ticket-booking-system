import request from 'supertest';
import { createApp } from '../src/app';
import { prisma } from '../src/db/prisma';
import { seedAdmin } from '../src/db/seed';
import { BookingsService } from '../src/features/bookings/bookings.service';
import { resetDatabase } from './helpers/db';

const app = createApp();

async function setupUsersAndEvent(seatsAvailable = 5, ticketPricePaise = 50000) {
  await seedAdmin();
  const adminRes = await request(app).post('/api/auth/login').send({
    email: 'admin@eventbook.test',
    password: 'AdminPassword123!',
  });
  const user1Res = await request(app).post('/api/auth/register').send({
    name: 'User One',
    email: 'user1@example.com',
    password: 'Password123!',
  });
  const user2Res = await request(app).post('/api/auth/register').send({
    name: 'User Two',
    email: 'user2@example.com',
    password: 'Password123!',
  });

  const adminToken = adminRes.body.token as string;
  const eventRes = await request(app)
    .post('/api/events')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      eventCode: 'BOOK-001',
      name: 'Live Concert',
      venue: 'Main Stadium',
      category: 'CONCERT',
      dateTime: new Date(Date.now() + 7 * 86400_000).toISOString(),
      ticketPricePaise,
      seatsAvailable,
    });

  return {
    adminToken,
    user1: { id: user1Res.body.user.id as string, token: user1Res.body.token as string },
    user2: { id: user2Res.body.user.id as string, token: user2Res.body.token as string },
    event: eventRes.body.event as { id: string; seatsAvailable: number; dateTime: string },
  };
}

describe('Bookings API', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  describe('POST /api/events/:id/book & GET /api/bookings/me', () => {
    it('books tickets, snapshots price at booking time, decrements seats, and lists in /me', async () => {
      const { adminToken, user1, event } = await setupUsersAndEvent(10, 50000);

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${user1.token}`)
        .send({ tickets: 3 });

      expect(bookRes.status).toBe(201);
      expect(bookRes.body.booking).toMatchObject({
        id: expect.any(String),
        userId: user1.id,
        eventId: event.id,
        tickets: 3,
        totalPricePaise: 150000,
        status: 'CONFIRMED',
      });

      // Change event price afterwards — booking price snapshot must remain 150000
      await request(app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ticketPricePaise: 90000 });

      const updatedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(updatedEvent?.seatsAvailable).toBe(7);

      const meRes = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${user1.token}`);

      expect(meRes.status).toBe(200);
      expect(meRes.body.bookings).toHaveLength(1);
      expect(meRes.body.bookings[0].totalPricePaise).toBe(150000);
      expect(meRes.body.bookings[0].event.id).toBe(event.id);
    });

    it('rejects invalid ticket counts (0, negative, float) without changing seats', async () => {
      const { user1, event } = await setupUsersAndEvent(10);

      for (const tickets of [0, -2, 1.5, 'two']) {
        const res = await request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${user1.token}`)
          .send({ tickets });
        expect(res.status).toBe(400);
      }

      const inDb = await prisma.event.findUnique({ where: { id: event.id } });
      expect(inDb?.seatsAvailable).toBe(10);
    });

    it('rejects booking when tickets exceed seatsAvailable with 409', async () => {
      const { user1, event } = await setupUsersAndEvent(2);

      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${user1.token}`)
        .send({ tickets: 3 });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('INSUFFICIENT_SEATS');

      const inDb = await prisma.event.findUnique({ where: { id: event.id } });
      expect(inDb?.seatsAvailable).toBe(2);
    });

    it('blocks booking past events and exact start-time boundary via injected clock', async () => {
      const { user1 } = await setupUsersAndEvent(10);
      const exactStart = new Date('2027-06-01T12:00:00.000Z');

      const seededEvent = await prisma.event.create({
        data: {
          eventCode: 'BOUNDARY-1',
          name: 'Boundary Show',
          venue: 'Hall',
          category: 'THEATRE',
          dateTime: exactStart,
          ticketPricePaise: 10000,
          seatsAvailable: 10,
        },
      });

      const serviceAtStart = new BookingsService(undefined, () => exactStart);
      await expect(serviceAtStart.bookTickets(user1.id, seededEvent.id, 1)).rejects.toMatchObject({
        statusCode: 409,
        code: 'EVENT_ALREADY_STARTED',
      });
    });

    it('prevents overselling under concurrent booking requests', async () => {
      const { user1, user2, event } = await setupUsersAndEvent(5);

      // 5 concurrent requests each asking for 2 tickets (10 requested for 5 seats)
      const tokens = [user1.token, user2.token, user1.token, user2.token, user1.token];
      const responses = await Promise.all(
        tokens.map((token) =>
          request(app)
            .post(`/api/events/${event.id}/book`)
            .set('Authorization', `Bearer ${token}`)
            .send({ tickets: 2 }),
        ),
      );

      const successes = responses.filter((r) => r.status === 201);
      const conflicts = responses.filter((r) => r.status === 409);

      expect(successes).toHaveLength(2);
      expect(conflicts).toHaveLength(3);

      const inDb = await prisma.event.findUnique({ where: { id: event.id } });
      expect(inDb?.seatsAvailable).toBe(1);
    });
  });

  describe('POST /api/bookings/:id/cancel', () => {
    it('cancels own booking, restores seats, and blocks double cancellation', async () => {
      const { user1, user2, event } = await setupUsersAndEvent(10);

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${user1.token}`)
        .send({ tickets: 4 });
      const bookingId = bookRes.body.booking.id as string;

      // Another user cannot cancel
      const otherCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${user2.token}`);
      expect(otherCancel.status).toBe(403);

      // Owner cancels
      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${user1.token}`);
      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.booking.status).toBe('CANCELLED');
      expect(cancelRes.body.booking.cancelledAt).toBeTruthy();

      const inDb = await prisma.event.findUnique({ where: { id: event.id } });
      expect(inDb?.seatsAvailable).toBe(10);

      // Double cancellation fails with 409
      const secondCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${user1.token}`);
      expect(secondCancel.status).toBe(409);
      expect(secondCancel.body.error.code).toBe('ALREADY_CANCELLED');
    });

    it('blocks cancellation at or after event start time via injected clock', async () => {
      const { user1 } = await setupUsersAndEvent(10);
      const exactStart = new Date('2027-06-01T12:00:00.000Z');

      const seededEvent = await prisma.event.create({
        data: {
          eventCode: 'CANCEL-BOUNDARY',
          name: 'Boundary Show',
          venue: 'Hall',
          category: 'THEATRE',
          dateTime: exactStart,
          ticketPricePaise: 10000,
          seatsAvailable: 8,
        },
      });

      const booking = await prisma.booking.create({
        data: {
          userId: user1.id,
          eventId: seededEvent.id,
          tickets: 2,
          totalPricePaise: 20000,
          status: 'CONFIRMED',
        },
      });

      const serviceAtStart = new BookingsService(undefined, () => exactStart);
      await expect(serviceAtStart.cancelBooking(user1.id, booking.id)).rejects.toMatchObject({
        statusCode: 409,
        code: 'EVENT_ALREADY_STARTED',
      });
    });

    it('prevents double cancellation under concurrent requests', async () => {
      const { user1, event } = await setupUsersAndEvent(10);

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${user1.token}`)
        .send({ tickets: 4 });
      const bookingId = bookRes.body.booking.id as string;

      const responses = await Promise.all([
        request(app)
          .post(`/api/bookings/${bookingId}/cancel`)
          .set('Authorization', `Bearer ${user1.token}`),
        request(app)
          .post(`/api/bookings/${bookingId}/cancel`)
          .set('Authorization', `Bearer ${user1.token}`),
      ]);

      const successes = responses.filter((r) => r.status === 200);
      const conflicts = responses.filter((r) => r.status === 409);

      expect(successes).toHaveLength(1);
      expect(conflicts).toHaveLength(1);

      const inDb = await prisma.event.findUnique({ where: { id: event.id } });
      expect(inDb?.seatsAvailable).toBe(10);
    });
  });
});
