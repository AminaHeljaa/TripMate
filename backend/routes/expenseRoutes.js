import { Router } from 'express';
import { expenseController } from '../controllers/expenseController.js';
import { authenticateToken } from '../middleware/authMiddleware.js';

export const expenseRoutes = Router();
expenseRoutes.use(authenticateToken);
expenseRoutes.get('/trips/:tripId/expenses', expenseController.list);
expenseRoutes.post('/trips/:tripId/expenses', expenseController.create);
expenseRoutes.put('/expenses/:id', expenseController.update);
expenseRoutes.delete('/expenses/:id', expenseController.remove);
// Evidencija konkretne uplate između dva člana, uz korištenje HTTP PUT metode.
expenseRoutes.put('/trips/:tripId/settlements', expenseController.settle);
