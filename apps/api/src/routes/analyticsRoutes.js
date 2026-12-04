import { Router } from 'express';
import { dashboardAnalytics } from '../controllers/analyticsController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();
router.get('/dashboard', authenticate, dashboardAnalytics);

export default router;
