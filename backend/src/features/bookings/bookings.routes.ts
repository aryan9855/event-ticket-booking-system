import { Router } from 'express';
import { authenticate } from '../../shared/auth.middleware';
import { BookingsController } from './bookings.controller';

export function createBookingsRouter(): Router {
  const router = Router();
  const controller = new BookingsController();

  router.use(authenticate);

  router.get('/me', controller.myBookings);
  router.post('/:id/cancel', controller.cancel);

  return router;
}

export function createEventBookingRouter(): Router {
  const router = Router();
  const controller = new BookingsController();

  router.use(authenticate);
  router.post('/:id/book', controller.book);

  return router;
}
