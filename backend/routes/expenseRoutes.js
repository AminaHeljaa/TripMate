import { Router } from 'express';
import { expenseController } from '../controllers/expenseController.js';
import { authenticateToken } from '../middleware/authMiddleware.js';

export const expenseRoutes = Router();
expenseRoutes.get('/trips/:tripId/expenses', authenticateToken, expenseController.list);
expenseRoutes.post('/trips/:tripId/expenses', authenticateToken, expenseController.create);
expenseRoutes.put('/expenses/:id', authenticateToken, expenseController.update);
expenseRoutes.delete('/expenses/:id', authenticateToken, expenseController.remove);
expenseRoutes.put('/trips/:tripId/settlements', authenticateToken, expenseController.settle);
