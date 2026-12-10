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

if (require.main === module) {
  seedAdmin()
    .then(async () => {
      console.log('Admin seed completed');
      await prisma.$disconnect();
    })
    .catch(async (err) => {
      console.error('Admin seed failed:', err);
      await prisma.$disconnect();
      process.exit(1);
    });
}
