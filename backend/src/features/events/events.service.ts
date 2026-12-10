import { Prisma, type Event } from '@prisma/client';
import { AppError } from '../../shared/errors';
import { EventsRepository } from './events.repository';
import {
  MAX_SEATS,
  parseSearchDate,
  type CreateEventInput,
  type SearchEventsQuery,
  type UpdateEventInput,
} from './events.validation';

export function normalizeEventCode(code: string): string {
  return code.trim().toUpperCase();
}

export class EventsService {
  constructor(
    private readonly eventsRepo = new EventsRepository(),
    private readonly nowFn: () => Date = () => new Date(),
  ) {}

  async createEvent(input: CreateEventInput): Promise<Event> {
    const eventCode = normalizeEventCode(input.eventCode);
    const dateTime = new Date(input.dateTime);
    if (dateTime.getTime() <= this.nowFn().getTime()) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Event dateTime must be in the future', [
        { field: 'dateTime', message: 'Event dateTime must be in the future' },
      ]);
    }

    const existing = await this.eventsRepo.findByCode(eventCode);
    if (existing) {
      throw new AppError(409, 'EVENT_CODE_EXISTS', 'An event with this eventCode already exists');
    }

    try {
      return await this.eventsRepo.create({
        eventCode,
        name: input.name.trim(),
        venue: input.venue.trim(),
        category: input.category,
        dateTime,
        ticketPricePaise: input.ticketPricePaise,
        seatsAvailable: input.seatsAvailable,
      });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new AppError(409, 'EVENT_CODE_EXISTS', 'An event with this eventCode already exists');
      }
      throw err;
    }
  }

  async listUpcoming(): Promise<Event[]> {
    return this.eventsRepo.findUpcoming(this.nowFn());
  }

  async searchEvents(query: SearchEventsQuery): Promise<Event[]> {
    const dateFrom = query.dateFrom ? parseSearchDate(query.dateFrom, false) ?? undefined : undefined;
    const dateTo = query.dateTo ? parseSearchDate(query.dateTo, true) ?? undefined : undefined;

    return this.eventsRepo.searchUpcoming({
      now: this.nowFn(),
      name: query.name,
      venue: query.venue,
      category: query.category,
      dateFrom,
      dateTo,
      minPrice: query.minPrice,
      maxPrice: query.maxPrice,
    });
  }

  async updateEvent(id: string, input: UpdateEventInput): Promise<Event> {
    const existing = await this.eventsRepo.findById(id);
    if (!existing) {
      throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found');
    }

    let dateTime: Date | undefined;
    if (input.dateTime !== undefined) {
      dateTime = new Date(input.dateTime);
      if (dateTime.getTime() <= this.nowFn().getTime()) {
        throw new AppError(400, 'VALIDATION_ERROR', 'Event dateTime must be in the future', [
          { field: 'dateTime', message: 'Event dateTime must be in the future' },
        ]);
      }
    }

    const eventCode = input.eventCode !== undefined ? normalizeEventCode(input.eventCode) : undefined;
    if (eventCode && eventCode !== existing.eventCode) {
      const collision = await this.eventsRepo.findByCode(eventCode);
      if (collision) {
        throw new AppError(409, 'EVENT_CODE_EXISTS', 'An event with this eventCode already exists');
      }
    }

    try {
      return await this.eventsRepo.updateById(id, {
        ...(eventCode !== undefined ? { eventCode } : {}),
        ...(input.name !== undefined ? { name: input.name.trim() } : {}),
        ...(input.venue !== undefined ? { venue: input.venue.trim() } : {}),
        ...(input.category !== undefined ? { category: input.category } : {}),
        ...(dateTime !== undefined ? { dateTime } : {}),
        ...(input.ticketPricePaise !== undefined ? { ticketPricePaise: input.ticketPricePaise } : {}),
      });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new AppError(409, 'EVENT_CODE_EXISTS', 'An event with this eventCode already exists');
      }
      throw err;
    }
  }

  async deleteEvent(id: string): Promise<void> {
    const existing = await this.eventsRepo.findById(id);
    if (!existing) {
      throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found');
    }

    const bookingCount = await this.eventsRepo.countBookings(id);
    if (bookingCount > 0) {
      throw new AppError(
        409,
        'EVENT_HAS_BOOKINGS',
        'Cannot delete an event that has existing bookings',
      );
    }

    await this.eventsRepo.deleteById(id);
  }

  async addSeats(id: string, seats: number): Promise<Event> {
    const existing = await this.eventsRepo.findById(id);
    if (!existing) {
      throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found');
    }

    if (existing.seatsAvailable + seats > MAX_SEATS) {
      throw new AppError(400, 'VALIDATION_ERROR', `Total seats cannot exceed ${MAX_SEATS}`);
    }

    return this.eventsRepo.addSeats(id, seats);
  }
}
