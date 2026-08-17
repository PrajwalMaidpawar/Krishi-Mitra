import { Router } from 'express';
import { adminController } from './adminController';
import { authenticateToken, requireRole } from '../../middleware/auth';

const router = Router();

router.use(authenticateToken, requireRole('ADMIN'));

router.get('/stats', adminController.getDashboardStats);
router.get('/users', adminController.getAllUsers);
router.patch('/users/:id/status', adminController.updateUserStatus);
router.patch('/machinery/:id/approve', adminController.approveMachinery);
router.patch('/machinery/:id/reject', adminController.rejectMachinery);
router.get('/audit-logs', adminController.getAuditLogs);

export default router;
