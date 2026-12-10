import type { Booking, Event } from '@prisma/client';
import { prisma } from '../../db/prisma';
import { AppError } from '../../shared/errors';

export type BookingWithEvent = Booking & { event: Event };

export class BookingsRepository {
  async bookTicketsAtomic(
    userId: string,
    eventId: string,
    tickets: number,
    now: Date,
  ): Promise<BookingWithEvent> {
    return prisma.$transaction(async (tx) => {
      const updated = await tx.event.updateMany({
        where: {
          id: eventId,
          seatsAvailable: { gte: tickets },
          dateTime: { gt: now },
        },
        data: {
          seatsAvailable: { decrement: tickets },
        },
      });

      if (updated.count === 0) {
        const event = await tx.event.findUnique({ where: { id: eventId } });
        if (!event) {
          throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found');
        }
        if (event.dateTime.getTime() <= now.getTime()) {
          throw new AppError(
            409,
            'EVENT_ALREADY_STARTED',
            'Cannot book tickets for an event that has already started',
          );
        }
        throw new AppError(409, 'INSUFFICIENT_SEATS', 'Not enough seats available');
      }

      const event = await tx.event.findUniqueOrThrow({ where: { id: eventId } });
      const totalPricePaise = event.ticketPricePaise * tickets;

      return tx.booking.create({
        data: {
          userId,
          eventId,
          tickets,
          totalPricePaise,
          status: 'CONFIRMED',
          bookedAt: now,
        },
        include: { event: true },
      });
    });
  }

  async findByUserId(userId: string): Promise<BookingWithEvent[]> {
    return prisma.booking.findMany({
      where: { userId },
      include: { event: true },
      orderBy: { bookedAt: 'desc' },
    });
  }

  async cancelBookingAtomic(
    userId: string,
    bookingId: string,
    now: Date,
  ): Promise<BookingWithEvent> {
    return prisma.$transaction(async (tx) => {
      const booking = await tx.booking.findUnique({
        where: { id: bookingId },
        include: { event: true },
      });

      if (!booking) {
        throw new AppError(404, 'BOOKING_NOT_FOUND', 'Booking not found');
      }
      if (booking.userId !== userId) {
        throw new AppError(403, 'FORBIDDEN', 'You can only cancel your own bookings');
      }
      if (booking.event.dateTime.getTime() <= now.getTime()) {
        throw new AppError(
          409,
          'EVENT_ALREADY_STARTED',
          'Cannot cancel a booking after the event has started',
        );
      }

      const updated = await tx.booking.updateMany({
        where: { id: bookingId, status: 'CONFIRMED' },
        data: { status: 'CANCELLED', cancelledAt: now },
      });

      if (updated.count === 0) {
        throw new AppError(409, 'ALREADY_CANCELLED', 'Booking has already been cancelled');
      }

      await tx.event.update({
        where: { id: booking.eventId },
        data: { seatsAvailable: { increment: booking.tickets } },
      });

      return tx.booking.findUniqueOrThrow({
        where: { id: bookingId },
        include: { event: true },
      });
    });
  }
}
