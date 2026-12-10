import { BookingsRepository, type BookingWithEvent } from './bookings.repository';

export class BookingsService {
  constructor(
    private readonly bookingsRepo = new BookingsRepository(),
    private readonly nowFn: () => Date = () => new Date(),
  ) {}

  async bookTickets(userId: string, eventId: string, tickets: number): Promise<BookingWithEvent> {
    return this.bookingsRepo.bookTicketsAtomic(userId, eventId, tickets, this.nowFn());
  }

  async getMyBookings(userId: string): Promise<BookingWithEvent[]> {
    return this.bookingsRepo.findByUserId(userId);
  }

  async cancelBooking(userId: string, bookingId: string): Promise<BookingWithEvent> {
    return this.bookingsRepo.cancelBookingAtomic(userId, bookingId, this.nowFn());
  }
}
