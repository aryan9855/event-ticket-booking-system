import type { NextFunction, Request, Response } from 'express';
import { AuthService } from './auth.service';
import { registerSchema } from './auth.validation';

export class AuthController {
  constructor(private readonly authService = new AuthService()) {}

  register = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const input = registerSchema.parse(req.body);
      const result = await this.authService.register(input);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  };
}
