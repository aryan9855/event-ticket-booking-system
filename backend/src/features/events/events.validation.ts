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

const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function parseSearchDate(value: string, endOfDay: boolean): Date | null {
  const trimmed = value.trim();
  if (DATE_ONLY_REGEX.test(trimmed)) {
    const suffix = endOfDay ? 'T23:59:59.999+05:30' : 'T00:00:00.000+05:30';
    const parsed = new Date(`${trimmed}${suffix}`);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

const optionalPriceParam = z
  .string()
  .trim()
  .optional()
  .transform((val, ctx) => {
    if (val === undefined || val === '') return undefined;
    const num = Number(val);
    if (!Number.isInteger(num) || num < 0 || num > MAX_PRICE_PAISE) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Must be an integer between 0 and ${MAX_PRICE_PAISE}`,
      });
      return z.NEVER;
    }
    return num;
  });

export const searchEventsQuerySchema = z
  .object({
    name: z.string().trim().min(1).optional(),
    venue: z.string().trim().min(1).optional(),
    category: z
      .string()
      .trim()
      .transform((v) => v.toUpperCase())
      .pipe(categoryEnum)
      .optional(),
    dateFrom: z.string().trim().min(1).optional(),
    dateTo: z.string().trim().min(1).optional(),
    minPrice: optionalPriceParam,
    maxPrice: optionalPriceParam,
  })
  .superRefine((data, ctx) => {
    const fromDate = data.dateFrom ? parseSearchDate(data.dateFrom, false) : undefined;
    const toDate = data.dateTo ? parseSearchDate(data.dateTo, true) : undefined;

    if (data.dateFrom && !fromDate) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['dateFrom'], message: 'Invalid dateFrom' });
    }
    if (data.dateTo && !toDate) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['dateTo'], message: 'Invalid dateTo' });
    }
    if (fromDate && toDate && fromDate.getTime() > toDate.getTime()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['dateFrom'],
        message: 'dateFrom must be before or equal to dateTo',
      });
    }
    if (
      data.minPrice !== undefined &&
      data.maxPrice !== undefined &&
      data.minPrice > data.maxPrice
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['minPrice'],
        message: 'minPrice must be less than or equal to maxPrice',
      });
    }
  });

export type SearchEventsQuery = z.infer<typeof searchEventsQuerySchema>;

export const uuidParamSchema = z.string().uuid('Invalid event ID');

export const updateEventSchema = z
  .object({
    eventCode: z.string().trim().min(1).max(64).optional(),
    name: z.string().trim().min(1).max(200).optional(),
    venue: z.string().trim().min(1).max(200).optional(),
    category: categoryEnum.optional(),
    dateTime: z.string().datetime({ offset: true, message: 'Valid ISO-8601 dateTime is required' }).optional(),
    ticketPricePaise: z.number().int().min(0).max(MAX_PRICE_PAISE).optional(),
  })
  .strict();

export type UpdateEventInput = z.infer<typeof updateEventSchema>;

export const addSeatsSchema = z.object({
  seats: z.number().int().min(1, 'Seats must be at least 1').max(MAX_SEATS),
});

export type AddSeatsInput = z.infer<typeof addSeatsSchema>;
