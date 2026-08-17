import { Router } from 'express';
import { disputeController } from './disputeController';
import { authenticateToken, requireRole } from '../../middleware/auth';

const router = Router();

router.post('/', authenticateToken, disputeController.create);
router.get('/', authenticateToken, disputeController.list);
router.patch('/:id/resolve', authenticateToken, requireRole('ADMIN'), disputeController.resolve);

export default router;
