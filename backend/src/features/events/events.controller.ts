import type { NextFunction, Request, Response } from 'express';
import { EventsService } from './events.service';
import {
  addSeatsSchema,
  createEventSchema,
  searchEventsQuerySchema,
  updateEventSchema,
  uuidParamSchema,
} from './events.validation';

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

  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = uuidParamSchema.parse(req.params.id);
      const input = updateEventSchema.parse(req.body);
      const event = await this.eventsService.updateEvent(id, input);
      res.status(200).json({ event });
    } catch (err) {
      next(err);
    }
  };

  remove = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = uuidParamSchema.parse(req.params.id);
      await this.eventsService.deleteEvent(id);
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  };

  addSeats = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = uuidParamSchema.parse(req.params.id);
      const { seats } = addSeatsSchema.parse(req.body);
      const event = await this.eventsService.addSeats(id, seats);
      res.status(200).json({ event });
    } catch (err) {
      next(err);
    }
  };
}
