import { Router } from 'express';
import { authenticate, requireAdmin } from '../../shared/auth.middleware';
import { EventsController } from './events.controller';

export function createEventsRouter(): Router {
  const router = Router();
  const controller = new EventsController();

  router.use(authenticate);

  router.get('/', controller.listUpcoming);
  router.get('/search', controller.search);
  router.post('/', requireAdmin, controller.create);
  router.put('/:id', requireAdmin, controller.update);
  router.delete('/:id', requireAdmin, controller.remove);
  router.post('/:id/add-seats', requireAdmin, controller.addSeats);

  return router;
}
