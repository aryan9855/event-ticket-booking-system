import type { NextFunction, Request, Response } from 'express';
import { BookingsService } from './bookings.service';
import { bookTicketsSchema, uuidParamSchema } from './bookings.validation';

export class BookingsController {
  constructor(private readonly bookingsService = new BookingsService()) {}

  book = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const eventId = uuidParamSchema.parse(req.params.id);
      const { tickets } = bookTicketsSchema.parse(req.body);
      const booking = await this.bookingsService.bookTickets(req.user!.id, eventId, tickets);
      res.status(201).json({ booking });
    } catch (err) {
      next(err);
    }
  };

  myBookings = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const bookings = await this.bookingsService.getMyBookings(req.user!.id);
      res.status(200).json({ bookings });
    } catch (err) {
      next(err);
    }
  };

  cancel = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const bookingId = uuidParamSchema.parse(req.params.id);
      const booking = await this.bookingsService.cancelBooking(req.user!.id, bookingId);
      res.status(200).json({ booking });
    } catch (err) {
      next(err);
    }
  };
}
