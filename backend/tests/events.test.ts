import request from 'supertest';
import { createApp } from '../src/app';
import { prisma } from '../src/db/prisma';
import { seedAdmin } from '../src/db/seed';
import { resetDatabase } from './helpers/db';

const app = createApp();

async function getTokens() {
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
  return {
    adminToken: adminRes.body.token as string,
    userToken: userRes.body.token as string,
  };
}

function futureIso(daysFromNow = 7): string {
  return new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000).toISOString();
}

describe('Events API - Create & List', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  describe('POST /api/events', () => {
    it('creates an event as admin with normalized eventCode and returns 201', async () => {
      const { adminToken } = await getTokens();
      const dateTime = futureIso(10);

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: '  conc-001  ',
          name: 'Rock Night',
          venue: 'Mumbai Arena',
          category: 'CONCERT',
          dateTime,
          ticketPricePaise: 150000,
          seatsAvailable: 200,
        });

      expect(res.status).toBe(201);
      expect(res.body.event).toMatchObject({
        id: expect.any(String),
        eventCode: 'CONC-001',
        name: 'Rock Night',
        venue: 'Mumbai Arena',
        category: 'CONCERT',
        ticketPricePaise: 150000,
        seatsAvailable: 200,
      });
    });

    it('allows zero price and zero seats', async () => {
      const { adminToken } = await getTokens();

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'FREE-001',
          name: 'Community Meetup',
          venue: 'Tech Hub',
          category: 'CONFERENCE',
          dateTime: futureIso(5),
          ticketPricePaise: 0,
          seatsAvailable: 0,
        });

      expect(res.status).toBe(201);
      expect(res.body.event.ticketPricePaise).toBe(0);
      expect(res.body.event.seatsAvailable).toBe(0);
    });

    it('rejects non-admin user with 403 and unauthenticated with 401', async () => {
      const { userToken } = await getTokens();
      const payload = {
        eventCode: 'EVT-1',
        name: 'Test',
        venue: 'Hall',
        category: 'OTHER',
        dateTime: futureIso(5),
        ticketPricePaise: 1000,
        seatsAvailable: 10,
      };

      const unauth = await request(app).post('/api/events').send(payload);
      expect(unauth.status).toBe(401);

      const forbidden = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send(payload);
      expect(forbidden.status).toBe(403);
    });

    it('rejects duplicate eventCode case-insensitively with 409', async () => {
      const { adminToken } = await getTokens();
      const base = {
        name: 'Event 1',
        venue: 'Hall',
        category: 'SPORTS',
        dateTime: futureIso(5),
        ticketPricePaise: 5000,
        seatsAvailable: 50,
      };

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...base, eventCode: 'EVT-99' });

      const dup = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...base, eventCode: '  evt-99 ' });

      expect(dup.status).toBe(409);
      expect(dup.body.error.code).toBe('EVENT_CODE_EXISTS');
    });

    it('rejects past dateTime, invalid category, negative or overflow values with 400', async () => {
      const { adminToken } = await getTokens();

      const pastRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'PAST-1',
          name: 'Past Event',
          venue: 'Hall',
          category: 'THEATRE',
          dateTime: new Date(Date.now() - 60_000).toISOString(),
          ticketPricePaise: 1000,
          seatsAvailable: 10,
        });
      expect(pastRes.status).toBe(400);

      const overflowRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'OVER-1',
          name: 'Overflow Event',
          venue: 'Hall',
          category: 'INVALID_CAT',
          dateTime: futureIso(2),
          ticketPricePaise: 100_000_001,
          seatsAvailable: -1,
        });
      expect(overflowRes.status).toBe(400);
    });
  });

  describe('GET /api/events', () => {
    it('requires JWT and returns only upcoming events sorted by dateTime asc', async () => {
      const { userToken } = await getTokens();

      const unauth = await request(app).get('/api/events');
      expect(unauth.status).toBe(401);

      await prisma.event.createMany({
        data: [
          {
            eventCode: 'PAST-EVT',
            name: 'Past Show',
            venue: 'Old Hall',
            category: 'THEATRE',
            dateTime: new Date(Date.now() - 3600_000),
            ticketPricePaise: 5000,
            seatsAvailable: 10,
          },
          {
            eventCode: 'LATER-EVT',
            name: 'Later Show',
            venue: 'Big Hall',
            category: 'CONCERT',
            dateTime: new Date(Date.now() + 10 * 86400_000),
            ticketPricePaise: 10000,
            seatsAvailable: 20,
          },
          {
            eventCode: 'SOONER-EVT',
            name: 'Sooner Show',
            venue: 'Small Hall',
            category: 'SPORTS',
            dateTime: new Date(Date.now() + 2 * 86400_000),
            ticketPricePaise: 7000,
            seatsAvailable: 30,
          },
        ],
      });

      const res = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.events).toHaveLength(2);
      expect(res.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'SOONER-EVT',
        'LATER-EVT',
      ]);
    });
  });
});
