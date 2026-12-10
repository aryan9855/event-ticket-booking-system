import bcrypt from 'bcryptjs';
import { env } from '../config/env';
import { prisma } from './prisma';

export async function seedAdmin(): Promise<void> {
  const email = env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = env.ADMIN_PASSWORD;
  const name = env.ADMIN_NAME.trim();

  if (!email || !password) {
    throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD must be set to seed admin user');
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  await prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      role: 'ADMIN',
    },
  });
}

export async function seedDemoData(): Promise<void> {
  const demoEmail = 'demo@eventbook.local';
  const existingUser = await prisma.user.findUnique({ where: { email: demoEmail } });
  if (!existingUser) {
    const passwordHash = await bcrypt.hash('DemoUser123!', 10);
    await prisma.user.create({
      data: {
        name: 'Demo Member',
        email: demoEmail,
        passwordHash,
        role: 'USER',
      },
    });
  }

  const eventCount = await prisma.event.count();
  if (eventCount === 0) {
    const daysFromNow = (days: number) => new Date(Date.now() + days * 24 * 60 * 60 * 1000);
    await prisma.event.createMany({
      data: [
        {
          eventCode: 'CONC-2027',
          name: 'Indie Horizon Live',
          venue: 'NSCI Dome, Mumbai',
          category: 'CONCERT',
          dateTime: daysFromNow(10),
          ticketPricePaise: 149900,
          seatsAvailable: 120,
        },
        {
          eventCode: 'CONF-2027',
          name: 'India TypeScript & Systems Conf',
          venue: 'BIEC, Bengaluru',
          category: 'CONFERENCE',
          dateTime: daysFromNow(18),
          ticketPricePaise: 299900,
          seatsAvailable: 85,
        },
        {
          eventCode: 'SPRT-2027',
          name: 'Premier Badminton Finals',
          venue: 'Indira Gandhi Arena, Delhi',
          category: 'SPORTS',
          dateTime: daysFromNow(25),
          ticketPricePaise: 79900,
          seatsAvailable: 8,
        },
        {
          eventCode: 'THTR-2027',
          name: 'The Midnight Stage Play',
          venue: 'Prithvi Theatre, Mumbai',
          category: 'THEATRE',
          dateTime: daysFromNow(30),
          ticketPricePaise: 59900,
          seatsAvailable: 40,
        },
      ],
    });
  }
}

if (require.main === module) {
  seedAdmin()
    .then(() => seedDemoData())
    .then(async () => {
      console.log('Admin and demo seed completed');
      await prisma.$disconnect();
    })
    .catch(async (err) => {
      console.error('Admin seed failed:', err);
      await prisma.$disconnect();
      process.exit(1);
    });
}
