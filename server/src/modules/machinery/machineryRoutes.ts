import { Router } from 'express';
import { machineryController } from './machineryController';
import { authenticateToken, requireRole } from '../../middleware/auth';

const router = Router();

router.get('/', machineryController.list);
router.get('/:id', machineryController.getById);
router.get('/:id/availability', machineryController.checkAvailability);

// Protected routes
router.post('/', authenticateToken, requireRole('OWNER', 'ADMIN'), machineryController.create);
router.patch('/:id', authenticateToken, requireRole('OWNER', 'ADMIN'), machineryController.update);
router.post('/:id/maintenance', authenticateToken, requireRole('OWNER', 'ADMIN'), machineryController.blockMaintenance);

export default router;
