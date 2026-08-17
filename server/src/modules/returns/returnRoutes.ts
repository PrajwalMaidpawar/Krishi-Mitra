import { Router } from 'express';
import { returnController } from './returnController';
import { authenticateToken } from '../../middleware/auth';

const router = Router();

router.post('/request', authenticateToken, returnController.requestReturn);
router.post('/inspect', authenticateToken, returnController.completeInspection);

export default router;
