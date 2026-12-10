import { prisma } from '../../src/db/prisma';

export async function resetDatabase(): Promise<void> {
  await prisma.$transaction([
    prisma.booking.deleteMany(),
    prisma.event.deleteMany(),
    prisma.user.deleteMany(),
  ]);
}
