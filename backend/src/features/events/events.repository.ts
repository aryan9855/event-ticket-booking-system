import type { Category, Event } from '@prisma/client';
import { prisma } from '../../db/prisma';

export interface CreateEventData {
  eventCode: string;
  name: string;
  venue: string;
  category: Category;
  dateTime: Date;
  ticketPricePaise: number;
  seatsAvailable: number;
}

export class EventsRepository {
  async findByCode(eventCode: string): Promise<Event | null> {
    return prisma.event.findUnique({ where: { eventCode } });
  }

  async create(data: CreateEventData): Promise<Event> {
    return prisma.event.create({ data });
  }

  async findUpcoming(now: Date): Promise<Event[]> {
    return prisma.event.findMany({
      where: { dateTime: { gt: now } },
      orderBy: { dateTime: 'asc' },
    });
  }
}
