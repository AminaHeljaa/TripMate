import { Router } from 'express';
import {
    getProfile,
    updateProfile
} from '../controllers/profileController.js';

import { authenticateToken } from '../middleware/authMiddleware.js';

export const profileRoutes = Router();

// Dohvat profila
profileRoutes.get('/me', authenticateToken, getProfile);

// Ažuriranje profila
profileRoutes.put('/me', authenticateToken, updateProfile);
