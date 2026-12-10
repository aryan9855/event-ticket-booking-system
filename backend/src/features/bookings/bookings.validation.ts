import { z } from 'zod';
import { MAX_SEATS } from '../events/events.validation';

export const uuidParamSchema = z.string().uuid('Invalid ID');

export const bookTicketsSchema = z.object({
  tickets: z.number().int('Tickets must be a whole number').min(1, 'At least 1 ticket is required').max(MAX_SEATS),
});

export type BookTicketsInput = z.infer<typeof bookTicketsSchema>;
