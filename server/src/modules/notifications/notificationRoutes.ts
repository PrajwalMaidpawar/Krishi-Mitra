import { Router } from 'express';
import { notificationController } from './notificationController';
import { authenticateToken } from '../../middleware/auth';

const router = Router();

router.get('/', authenticateToken, notificationController.list);
router.patch('/read-all', authenticateToken, notificationController.markAllAsRead);
router.patch('/:id/read', authenticateToken, notificationController.markAsRead);

export default router;
