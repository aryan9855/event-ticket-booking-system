import { Router } from 'express';
import { AuthController } from './auth.controller';

export function createAuthRouter(): Router {
  const router = Router();
  const controller = new AuthController();

  router.post('/register', controller.register);
  router.post('/login', controller.login);

  return router;
}
