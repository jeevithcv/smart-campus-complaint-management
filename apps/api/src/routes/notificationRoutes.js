import { Router } from 'express';
import { listNotifications, markAllRead, markNotificationRead } from '../controllers/notificationController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);
router.get('/', listNotifications);
router.post('/read-all', markAllRead);
router.patch('/:id/read', markNotificationRead);

export default router;
