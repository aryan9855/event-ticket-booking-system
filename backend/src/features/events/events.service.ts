import { Prisma, type Event } from '@prisma/client';
import { AppError } from '../../shared/errors';
import { EventsRepository } from './events.repository';
import type { CreateEventInput } from './events.validation';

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
}
