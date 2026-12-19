import { Router } from 'express';
import { tripController } from '../controllers/tripController.js';
import { authenticateToken } from '../middleware/authMiddleware.js';

export const tripRoutes = Router();
tripRoutes.use(authenticateToken);
tripRoutes.get('/', tripController.list);
tripRoutes.post('/', tripController.create);
tripRoutes.post('/join', tripController.join);
tripRoutes.get('/:id', tripController.get);
tripRoutes.put('/:id', tripController.update);
tripRoutes.delete('/:id', tripController.remove);
