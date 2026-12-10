import { Category } from '@prisma/client';
import { z } from 'zod';

export const MAX_PRICE_PAISE = 100_000_000;
export const MAX_SEATS = 1_000_000;

export const categoryEnum = z.nativeEnum(Category);

export const createEventSchema = z.object({
  eventCode: z.string().trim().min(1, 'Event code is required').max(64),
  name: z.string().trim().min(1, 'Name is required').max(200),
  venue: z.string().trim().min(1, 'Venue is required').max(200),
  category: categoryEnum,
  dateTime: z.string().datetime({ offset: true, message: 'Valid ISO-8601 dateTime is required' }),
  ticketPricePaise: z.number().int().min(0).max(MAX_PRICE_PAISE),
  seatsAvailable: z.number().int().min(0).max(MAX_SEATS),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
