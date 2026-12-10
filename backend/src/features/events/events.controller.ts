import type { NextFunction, Request, Response } from 'express';
import { EventsService } from './events.service';
import { createEventSchema, searchEventsQuerySchema } from './events.validation';

export class EventsController {
  constructor(private readonly eventsService = new EventsService()) {}

  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const input = createEventSchema.parse(req.body);
      const event = await this.eventsService.createEvent(input);
      res.status(201).json({ event });
    } catch (err) {
      next(err);
    }
  };

  listUpcoming = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const events = await this.eventsService.listUpcoming();
      res.status(200).json({ events });
    } catch (err) {
      next(err);
    }
  };

  search = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = searchEventsQuerySchema.parse(req.query);
      const events = await this.eventsService.searchEvents(query);
      res.status(200).json({ events });
    } catch (err) {
      next(err);
    }
  };
}
