import type { Category, Event, Prisma } from '@prisma/client';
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

export interface SearchEventsFilter {
  now: Date;
  name?: string;
  venue?: string;
  category?: Category;
  dateFrom?: Date;
  dateTo?: Date;
  minPrice?: number;
  maxPrice?: number;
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

  async searchUpcoming(filter: SearchEventsFilter): Promise<Event[]> {
    const conditions: Prisma.EventWhereInput[] = [{ dateTime: { gt: filter.now } }];

    if (filter.name) {
      conditions.push({ name: { contains: filter.name, mode: 'insensitive' } });
    }
    if (filter.venue) {
      conditions.push({ venue: { contains: filter.venue, mode: 'insensitive' } });
    }
    if (filter.category) {
      conditions.push({ category: filter.category });
    }
    if (filter.dateFrom) {
      conditions.push({ dateTime: { gte: filter.dateFrom } });
    }
    if (filter.dateTo) {
      conditions.push({ dateTime: { lte: filter.dateTo } });
    }
    if (filter.minPrice !== undefined) {
      conditions.push({ ticketPricePaise: { gte: filter.minPrice } });
    }
    if (filter.maxPrice !== undefined) {
      conditions.push({ ticketPricePaise: { lte: filter.maxPrice } });
    }

    return prisma.event.findMany({
      where: { AND: conditions },
      orderBy: { dateTime: 'asc' },
    });
  }

  async findById(id: string): Promise<Event | null> {
    return prisma.event.findUnique({ where: { id } });
  }

  async updateById(id: string, data: Partial<CreateEventData>): Promise<Event> {
    return prisma.event.update({ where: { id }, data });
  }

  async countBookings(eventId: string): Promise<number> {
    return prisma.booking.count({ where: { eventId } });
  }

  async deleteById(id: string): Promise<void> {
    await prisma.event.delete({ where: { id } });
  }

  async addSeats(id: string, seats: number): Promise<Event> {
    return prisma.event.update({
      where: { id },
      data: { seatsAvailable: { increment: seats } },
    });
  }
}
