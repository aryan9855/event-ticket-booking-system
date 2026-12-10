import request from 'supertest';
import { createApp } from '../src/app';
import { prisma } from '../src/db/prisma';
import { resetDatabase } from './helpers/db';

const app = createApp();

async function getUserToken(): Promise<string> {
  const res = await request(app).post('/api/auth/register').send({
    name: 'Searcher',
    email: 'searcher@example.com',
    password: 'Password123!',
  });
  return res.body.token as string;
}

describe('GET /api/events/search', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('filters by name, venue, category, price range, and date range with AND, upcoming only', async () => {
    const token = await getUserToken();

    await prisma.event.createMany({
      data: [
        {
          eventCode: 'PAST-CONC',
          name: 'Rock Concert',
          venue: 'Mumbai Arena',
          category: 'CONCERT',
          dateTime: new Date('2020-01-10T14:00:00.000Z'),
          ticketPricePaise: 50000,
          seatsAvailable: 100,
        },
        {
          eventCode: 'ROCK-MUM',
          name: 'Indie Rock Night',
          venue: 'Mumbai Dome',
          category: 'CONCERT',
          // 2027-05-10 20:00 IST = 2027-05-10T14:30:00.000Z
          dateTime: new Date('2027-05-10T14:30:00.000Z'),
          ticketPricePaise: 100000,
          seatsAvailable: 50,
        },
        {
          eventCode: 'ROCK-DEL',
          name: 'Indie Rock Live',
          venue: 'Delhi Stadium',
          category: 'CONCERT',
          dateTime: new Date('2027-05-11T14:30:00.000Z'),
          ticketPricePaise: 150000,
          seatsAvailable: 50,
        },
        {
          eventCode: 'TECH-MUM',
          name: 'JS Conf India',
          venue: 'Mumbai Convention',
          category: 'CONFERENCE',
          dateTime: new Date('2027-05-10T09:00:00.000Z'),
          ticketPricePaise: 200000,
          seatsAvailable: 50,
        },
      ],
    });

    // Combined AND filter: name + venue + category + price range
    const res1 = await request(app)
      .get('/api/events/search')
      .query({
        name: 'rock',
        venue: 'mumbai',
        category: 'concert',
        minPrice: '50000',
        maxPrice: '120000',
      })
      .set('Authorization', `Bearer ${token}`);

    expect(res1.status).toBe(200);
    expect(res1.body.events).toHaveLength(1);
    expect(res1.body.events[0].eventCode).toBe('ROCK-MUM');

    // IST date-only range: dateTo=2027-05-10 should include ROCK-MUM (20:00 IST on May 10 -> 14:30 UTC)
    // and TECH-MUM, and exclude ROCK-DEL (May 11) and PAST-CONC (2020)
    const res2 = await request(app)
      .get('/api/events/search')
      .query({ dateFrom: '2027-05-10', dateTo: '2027-05-10' })
      .set('Authorization', `Bearer ${token}`);

    expect(res2.status).toBe(200);
    expect(res2.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
      'TECH-MUM',
      'ROCK-MUM',
    ]);
  });

  it('rejects invalid price/date ranges or invalid category with 400', async () => {
    const token = await getUserToken();

    const badPrice = await request(app)
      .get('/api/events/search')
      .query({ minPrice: '2000', maxPrice: '1000' })
      .set('Authorization', `Bearer ${token}`);
    expect(badPrice.status).toBe(400);

    const badDate = await request(app)
      .get('/api/events/search')
      .query({ dateFrom: '2027-05-12', dateTo: '2027-05-10' })
      .set('Authorization', `Bearer ${token}`);
    expect(badDate.status).toBe(400);

    const badCategory = await request(app)
      .get('/api/events/search')
      .query({ category: 'UNKNOWN' })
      .set('Authorization', `Bearer ${token}`);
    expect(badCategory.status).toBe(400);
  });
});
